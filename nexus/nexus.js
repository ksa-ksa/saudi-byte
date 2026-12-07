'use strict';

import {intelligenceRoutes,mountIntelligence} from './intelligence.js';
import {appendMessage,labelPlayback,localizeMessageControls} from './intelligence-message.mjs';
import {answerLinaSite,renderLinaSiteControls} from './lina-site.mjs';
import {publicSections as sections,homeSection} from './public-sections.mjs';
import {entertainmentTabs} from './entertainment-navigation.mjs';
import {createVoiceTransport,paintWavPlayback} from './omni-voice.js';
import {attachOmniTools} from './omni-tools.js';
import {cleanTurns,conversationArchive,taskHistory} from './omni-history.js';
import {translated,staticTranslations} from './omni-language.js';
import {cleanTools} from './clean-tools.js';
import {sectionView} from './section-view.js';
import {diagnosis,identify,mountBlackbox} from './blackbox-pro.mjs';
import {mountMyByte} from './my-byte.js';
import {mountHomeSports} from './home-sports.js';

(() => {
  const get = id => document.getElementById(id);
  const node = (name, text, className) => {
    const value = document.createElement(name);
    if (text != null) value.textContent = text;
    if (className) value.className = className;
    return value;
  };
  const heartPreview=location.hostname==='saudi-99-preview-git-nexus-reference-preview-saudi-byte.vercel.app';
  const sectionURL = section => '/#section=' + encodeURIComponent(section);
  const contents=new Map([...sections,homeSection].map(([id,ar,en])=>[id,{ar,en}]));
  const link = (txt, href) => {
    const a = node('a', txt);
    a.href = href;
    return a;
  };
  function external(row) {
    try {
      const url = new URL(row.url);
      if (url.protocol !== 'https:' || url.username || url.password || !row.title) return null;
      const a = link(String(row.title).slice(0, 220), url.href);
      a.rel = 'noreferrer noopener';
      a.target = '_blank';
      return a;
    } catch { return null; }
  }

  function menuIcon(name){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('aria-hidden','true');
    const use=document.createElementNS('http://www.w3.org/2000/svg','use');
    use.setAttribute('href','#'+name);
    svg.append(use);return svg;
  }
  const menuGroups=[
    {ar:'الألعاب والمودات',en:'Games and mods',icon:'i-game',items:[['games','i-game'],['mods','i-layers'],['trending','i-spark-menu'],['upcoming','i-clock-menu'],['deals','i-tag'],['free','i-tag']]},
    {ar:'التقنية والكمبيوتر',en:'Technology',icon:'i-chip',items:[['apps','i-layers'],['lab','i-chip'],['themes','i-gpu'],['guides','i-book']]},
    {ar:'الرياضة والترفيه',en:'Sports and entertainment',icon:'i-film',items:[['movies','i-film'],['anime','i-spark-menu'],['tv','i-tv-menu'],['sports','i-game','مباريات كرة القدم','Football matches','/nexus/sports.html']]},
    {ar:'مركز الأدوات',en:'Tools center',icon:'i-grid-menu',key:'tools',items:[
      ['my-byte','i-clock-menu','مساحتي والمفضلة','My Byte and favorites'],
      ['service-home','i-home','تطبيق الموقع للمتصفح','Web app',sectionURL('home')],
      ['extension','i-box','إضافة Chrome وEdge','Chrome & Edge extension','/nexus/extension/'],
      ['speed','i-radar','قياس السرعة — SPEED PRO','Speed PRO','/nexus/speed-pro.html'],
      ['health','i-pulse','مركز صحة الجهاز','Device health center',sectionURL('health')],
      ['compat','i-game','توافق الألعاب','Game compatibility',sectionURL('health')+'&tool=sb-compat'],
      ['toolbox','i-grid-menu','أدوات سعودي بايت','Saudi Byte Toolbox','/nexus/toolbox.html'],
      ['blackbox','i-box','مركز تشخيص الأعطال','Crash diagnosis center'],
      ['radar','i-radar','GLOBAL RADAR','GLOBAL RADAR'],
      ['lina','i-mic','لينا OMNI','Lina OMNI'],
      ['workbench','i-code-menu','محرر الأكواد والملفات','Code and file editor'],
      ['omni-tools','i-grid-menu','أدوات لينا ومساحة العمل','Lina tools and workspace']
    ]}
  ];
  for(const group of menuGroups){
    const section=node('section',null,'nexus-menu-group');section.dataset.menuGroup=group.key||'content';
    const title=node('h3',null,'nexus-menu-group-title');
    const name=node('span',group.ar);name.dataset.copyEn=group.en;
    title.append(menuIcon(group.icon),name);section.append(title);
    const items=node('div',null,'nexus-menu-items');
    for(const [id,icon,ar,en,href] of group.items){
      if(heartPreview&&id==='workbench')continue;
      const info=ar?{ar,en}:contents.get(id);
      const item=href||!ar?link('',href||sectionURL(id)):node('button');
      if(item.tagName==='BUTTON'){item.type='button';item.dataset.panel=id;}
      item.className='nexus-menu-item';
      const label=node('span',info.ar,'nexus-menu-label');label.dataset.copyEn=info.en;
      item.append(menuIcon(icon),label);items.append(item);
    }
    section.append(items);get('section-links').append(section);
  }
  function paintMenuCurrent(section){
    for(const item of get('section-links').querySelectorAll('a')){
      const current=Boolean(section)&&item.getAttribute('href')===sectionURL(section);
      if(current)item.setAttribute('aria-current','page');else item.removeAttribute('aria-current');
    }
  }
  const menuDialog=get('menu');
  function paintMenuOpen(open){
    for(const button of document.querySelectorAll('.top [data-panel="menu"]'))button.setAttribute('aria-expanded',String(open));
  }
  menuDialog.addEventListener('close',()=>{paintMenuOpen(false);menuDialog.classList.remove('tools-only');for(const group of menuDialog.querySelectorAll('[data-menu-group]'))group.hidden=false;const title=get('menu-name');title.textContent=say('أقسام سعودي بايت','Explore Saudi Byte');title.dataset.copyAr='أقسام سعودي بايت';title.dataset.copyEn='Explore Saudi Byte';if(location.hash==='#tools')history.replaceState(null,'',location.pathname+location.search);});
  menuDialog.addEventListener('click',event=>{
    if(event.target!==menuDialog)return;
    const rect=menuDialog.getBoundingClientRect();
    if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)menuDialog.close();
  });
  let unread = 0;
  const frame=get('nexus-content'), shell=get('nexus-section'), heading=get('nexus-section-heading');
  const localize=staticTranslations(document.documentElement);
  const providerEvents=new Map();
  const localSearchItems=new Map();
  let myByte,cleanUI,serviceSummary=null,providerError=null,cloudReady=null;
  function renderProviderUsage(){
    const text=(ar,en)=>language==='en'?en:ar;
    const rows=[...providerEvents.values()].reverse().map(item=>{
      const meta=[item.label,text('ردود ناجحة','Successful replies')+' '+item.success,
        text('أخطاء','Errors')+' '+item.errors];
      if(item.used!==null)meta.push(text('توكنات أبلغ عنها المزوّد','Provider-reported tokens')+' '+item.used);
      if(item.remaining!==null)meta.push(text('طلبات متبقية عند آخر رد','Requests left on last reply')+' '+item.remaining);
      if(item.tokensLeft!==null)meta.push(text('توكنات متبقية عند آخر رد','Tokens left on last reply')+' '+item.tokensLeft);
      if(item.retry!==null)meta.push(text('مهلة إعادة المحاولة','Retry delay')+' '+item.retry+'s');
      return node('li',meta.join(' · '));
    });
    get('provider-usage').replaceChildren(...rows);
  }
  function observeProvider(response){
    const names={groq:'Groq',groq_vision:'Groq Vision',groq_transcription:'Groq Whisper',groq_voice:'Groq Orpheus',
      gemini:'Gemini',openrouter:'OpenRouter Free',cloudflare_image:'Cloudflare Workers AI',kokoro:'Kokoro'};
    const id=response.headers.get('x-sb-provider');
    if(!Object.hasOwn(names,id)||get('lina-private').checked)return;
    const count=key=>{
      const value=response.headers.get(key);
      return value!==null&&/^\d{1,9}$/.test(value)?Number(value):null;
    };
    const entry=providerEvents.get(id)||{label:names[id],success:0,errors:0,used:null};
    if(response.ok)entry.success++;else entry.errors++;
    providerError=response.ok?null:response.status;
    cleanUI?.refresh();
    const used=count('x-sb-tokens-used');
    if(used!==null)entry.used=(entry.used??0)+used;
    entry.remaining=count('x-sb-requests-left');
    entry.tokensLeft=count('x-sb-tokens-left');
    entry.retry=count('retry-after');
    providerEvents.delete(id);providerEvents.set(id,entry);
    renderProviderUsage();
  }
  let language='ar', frameReady=false, activeSection='';
  const say=(ar,en)=>language==='en'?en:ar;
  const standalonePages=new Map([
    ['/nexus/sports.html',['sports','مباريات كرة القدم','Football matches']],
    ['/nexus/speed-pro.html',['speed','سرعة الاتصال','Connection speed']],
    ['/nexus/toolbox.html',['toolbox','صندوق الأدوات','Toolbox']],
    ['/about.html',['about','عن سعودي بايت','About Saudi Byte']],
    ['/privacy.html',['privacy','الخصوصية','Privacy']]
  ]);
  let intelligence;
  const testVoice=heartPreview&&new URLSearchParams(location.search).get('linaVoiceTest')==='1';
  function replaceRoute(route){
    const url=new URL(route,location.origin);
    if(testVoice)url.searchParams.set('linaVoiceTest','1');
    history.replaceState(null,'',url);
  }
  function navigateIntelligence(route){
    const url=new URL(route,location.origin);
    if(testVoice)url.searchParams.set('linaVoiceTest','1');
    if(url.href!==location.href)history.pushState(null,'',url);
    syncSection();
    openLinkedPanel();
  }
  function intelligencePath(path=location.pathname){
    return Object.hasOwn(intelligenceRoutes,path)?intelligenceRoutes[path]:'';
  }
  let standaloneFrame;
  function navigateStandalone(url){
    const page=standalonePages.get(url.pathname);
    const tool=page?.[0]==='toolbox'&&/^(?:#image|#pdf)$/.test(url.hash)?url.hash.slice(1):'';
    if(!heartPreview||!page||url.origin!==location.origin||url.search||(url.hash&&!tool)||
      get('lina').dataset.realtimeSession!=='active')return false;
    navigateIntelligence('/#page='+page[0]+(tool?'&tool='+tool:''));
    return true;
  }
  function preserveVoiceNavigation(event){
    const link=event.target.closest('a[href]');
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||
      !link||link.hasAttribute('download')||(link.target&&link.target!=='_self'))return;
    const url=new URL(link.href,location.href);
    if(heartPreview&&get('lina').dataset.realtimeSession==='active'&&
      url.protocol==='https:'&&url.origin!==location.origin){
      link.target='_blank';
      link.relList.add('noopener','noreferrer');
      return;
    }
    if(heartPreview&&intelligencePath()&&url.origin===location.origin&&
      /^#(?:section=|page=|home$)/.test(url.hash)){
      event.preventDefault();
      navigateIntelligence('/'+url.hash);
      return;
    }
    if(heartPreview&&url.origin===location.origin&&(intelligencePath(url.pathname)||intelligencePath()&&url.pathname==='/')){
      event.preventDefault();
      navigateIntelligence(url);
      return;
    }
    if(navigateStandalone(url)){
      event.preventDefault();
      return;
    }
    const fromStandalone=standaloneFrame&&event.currentTarget===standaloneFrame.contentDocument;
    const requested=url.searchParams.get('sb-section');
    if(url.origin===location.origin&&url.pathname==='/'&&(fromStandalone||
      (get('lina').dataset.realtimeSession==='active'&&contents.has(requested)))){
      event.preventDefault();
      location.hash=requested&&contents.has(requested)?sectionURL(requested).split('#')[1]:url.hash;
    }
  }
  document.addEventListener('click',preserveVoiceNavigation);
  document.addEventListener('lina-open-page',event=>{
    event.detail.handled=navigateStandalone(new URL(event.detail.path,location.origin));
  });
  const sectionsView=sectionView({frame,heading,filters:get('section-filters'),language:()=>language});
  try{if(localStorage.getItem('directory_lang')==='en')language='en';}catch{}
  const categoryGroups=[
    {ar:'الألعاب والمودات',en:'Games and mods',ids:[['games','i-game','مكتبة الألعاب','Game library'],['mods','i-layers','ورشة المودات','Mod workshop'],['trending','i-spark-menu','المودات الرائجة','Trending mods'],['upcoming','i-clock-menu','الإصدارات القادمة','Upcoming games'],['deals','i-tag','العروض','Deals'],['free','i-tag','الألعاب المجانية','Free games']]},
    {ar:'التقنية والكمبيوتر',en:'Technology and PC',ids:[['apps','i-layers'],['lab','i-chip','تجميعات الكمبيوتر','PC builds'],['themes','i-gpu'],['guides','i-book']]},
    {ar:'الرياضة والترفيه',en:'Sports and entertainment',ids:[['movies','i-film'],['anime','i-spark-menu'],['tv','i-tv-menu']]},
    {ar:'خدمات سعودي بايت',en:'Saudi Byte services',ids:[['home','i-home']]}
  ];
  const toolGroups={
    lab:{select:'sb-lab-category',default:'sb-builder',items:[
      ['sb-builder','i-chip','بناء تجميعة','PC builder'],
      ['sb-compare','i-layers','مقارنة القطع','Hardware comparison'],
      ['sb-hardware-compare','i-tag','أسعار القطع','Part prices'],
      ['labGrid','i-box','مراجع القطع','Hardware references']]},
    health:{select:'sb-health-category',default:'sb-protection-health',items:[
      ['sb-protection-health','i-pulse','النظام والتحديثات','System and updates'],
      ['sb-pc','i-chip','المواصفات والتعريفات','Specs and drivers'],
      ['sb-compat','i-game','توافق الألعاب','Game compatibility'],
      ['sb-speed','i-radar','سرعة الاتصال','Connection speed'],
      ['sb-safe-guide','i-book','إخلاء المسؤولية','Disclaimer']]}
  };
  function toolURL(section,tool){return sectionURL(section)+'&tool='+encodeURIComponent(tool);}
  function selectedTool(section){
    const config=toolGroups[section];
    if(!config)return '';
    const requested=new URLSearchParams(location.hash.slice(1)).get('tool');
    if(config.items.some(([id])=>id===requested))return requested;
    return config.default;
  }
  function renderSectionNav(){
    const group=categoryGroups.find(g=>g.ids.some(([id])=>id===activeSection));
    const nav=get('nexus-category-nav'), tools=get('nexus-tool-nav');
    nav.replaceChildren();tools.replaceChildren();
    nav.hidden=!group||group.ids.length<2;
    tools.hidden=!toolGroups[activeSection];
    nav.setAttribute('aria-label',say('أقسام المجموعة','Category sections'));
    tools.setAttribute('aria-label',say('أدوات القسم','Section tools'));
    if(group&&!nav.hidden){
      const label=node('span',say(group.ar,group.en),'nexus-nav-label');nav.append(label);
      for(const [id,icon,ar,en] of group.ids){
        const item=link('',sectionURL(id));item.className='nexus-section-tab';
        item.append(menuIcon(icon),node('span',say(ar||contents.get(id).ar,en||contents.get(id).en)));
        if(id===activeSection)item.setAttribute('aria-current','page');
        nav.append(item);
      }
    }
    if(['movies','anime','tv'].includes(activeSection)){const sports=link('','/nexus/sports.html');sports.className='nexus-section-tab';sports.append(menuIcon('i-game'),node('span',say('مباريات كرة القدم','Football matches')));nav.append(sports);}
    const contextual={
      games:[['i-chip','توافق جهازك مع الألعاب','Game compatibility','/#section=health&tool=sb-compat'],['i-box','تشخيص الأعطال','Crash diagnosis','#blackbox'],['i-radar','حالة السيرفرات','Game server status','#radar']],
      apps:[['i-box','تشخيص أخطاء البرامج','App error diagnosis','#blackbox'],['i-pulse','فحص النظام والتحديثات','System and updates','/#section=health&tool=sb-protection-health']],
      guides:[['i-box','مركز تشخيص الأعطال','Crash diagnosis','#blackbox']]
    }[activeSection];
    if(contextual){tools.hidden=false;tools.append(node('span',say('اختصارات مرتبطة','Related shortcuts'),'nexus-nav-label'));for(const [icon,ar,en,href] of contextual){const item=link('',href);item.className='nexus-section-tab';item.append(menuIcon(icon),node('span',say(ar,en)));if(href==='#blackbox'||href==='#radar'){item.addEventListener('click',e=>{e.preventDefault();show(href.slice(1));});}tools.append(item);}}
    const config=toolGroups[activeSection];
    if(config){
      const label=node('span',say('أدوات القسم','Section tools'),'nexus-nav-label');tools.append(label);
      for(const [id,icon,ar,en] of config.items){
        const item=link('',toolURL(activeSection,id));item.className='nexus-section-tab';
        item.append(menuIcon(icon),node('span',say(ar,en)));
        if(id===selectedTool(activeSection))item.setAttribute('aria-current','page');
        tools.append(item);
      }
    }
  }
  function applySectionTool(child){
    const config=toolGroups[activeSection], id=selectedTool(activeSection);
    if(!config||!child||child.querySelector('.page.show')?.id!==activeSection)return;
    const select=child.getElementById(config.select);
    if(!select||![...select.options].some(option=>option.value===id))return;
    if(select.value!==id){
      select.value=id;
      select.dispatchEvent(new child.defaultView.Event('change',{bubbles:true}));
    }
  }
  function paintPrimaryNav(){
    const group=categoryGroups.find(g=>g.ids.some(([id])=>id===activeSection));
    for(const item of document.querySelectorAll('.primary a')){
      const target=new URLSearchParams(item.hash.slice(1)).get('section');
      const current=activeSection?(target===activeSection||Boolean(target&&group?.ids.some(([id])=>id===target))):item.getAttribute('href')==='/';
      item.classList.toggle('is-current',current);
      if(current)item.setAttribute('aria-current','page');else item.removeAttribute('aria-current');
    }
  }
  function frameLanguage(){
    const doc=frame.contentDocument;
    if(doc&&doc.documentElement.lang!==language)doc.querySelector('.lang-switch button[data-lang="'+language+'"]')?.click();
  }
  function syncSection(){
    const ai=heartPreview?intelligencePath():'';
    intelligence?.sync(ai);
    if(ai){
      if(activeSection)frame.contentWindow?.dispatchEvent(new Event('sb-infinity-leave'));
      activeSection='';
      shell.hidden=true;
      get('nexus-home').hidden=true;
      if(standaloneFrame)standaloneFrame.hidden=true;
      paintMenuCurrent('');
      paintPrimaryNav();
      const home=get('nexus-home').ownerDocument.querySelector('.primary a[href="/"]');
      home?.classList.remove('is-current');
      home?.removeAttribute('aria-current');
      get('menu').close();
      return;
    }
    const previous=activeSection;
    const params=new URLSearchParams(location.hash.slice(1));
    const slug=params.get('section');
    const speed=slug==='health'&&params.get('tool')==='sb-speed';
    if(speed&&navigateStandalone(new URL('/nexus/speed-pro.html',location.origin)))return;
    const page=heartPreview&&[...standalonePages].find(([,entry])=>entry[0]===params.get('page'));
    if(standaloneFrame)standaloneFrame.hidden=!page;
    frame.hidden=Boolean(page);
    if(heartPreview&&get('lina').dataset.realtimeSession==='active'&&get('lina').open&&!get('lina').classList.contains('lina-mini'))setLiveSize('mini');
    if(page){
      if(previous)frame.contentWindow?.dispatchEvent(new Event('sb-infinity-leave'));
      activeSection='';
      shell.hidden=false;
      get('nexus-home').hidden=true;
      paintMenuCurrent('');
      paintPrimaryNav();
      renderSectionNav();
      get('section-save').hidden=true;
      get('section-filters').hidden=true;
      heading.textContent=say(page[1][1],page[1][2]);
      if(!standaloneFrame){
        standaloneFrame=document.createElement('iframe');
        standaloneFrame.id='nexus-standalone';
        standaloneFrame.setAttribute('allow',"camera 'none'; microphone 'none'; display-capture 'none'; geolocation 'none'");
        standaloneFrame.addEventListener('load',()=>{
          standaloneFrame.contentDocument?.addEventListener('click',preserveVoiceNavigation);
        });
        shell.append(standaloneFrame);
      }
      standaloneFrame.title=heading.textContent;
      const tool=params.get('tool');
      const src=page[0]+(page[1][0]==='toolbox'&&['image','pdf'].includes(tool)?'#'+tool:'');
      if(standaloneFrame.getAttribute('src')!==src)standaloneFrame.src=src;
      get('menu').close();
      return;
    }
    const oldTool=new URLSearchParams(location.hash.slice(1)).get('tool');
    if(slug==='lab'&&oldTool==='sb-upgrade')replaceRoute(toolURL('lab','sb-builder'));
    if(slug==='lab'&&oldTool==='sb-fix'){replaceRoute('/#blackbox');show('blackbox');return;}
    if(slug==='health'&&new URLSearchParams(location.hash.slice(1)).get('tool')==='sb-speed'){location.replace('/nexus/speed-pro.html');return;}
    activeSection=contents.has(slug)?slug:'';
    paintMenuCurrent(activeSection);
    shell.hidden=!activeSection;
    get('nexus-home').hidden=Boolean(activeSection);
    paintPrimaryNav();
    renderSectionNav();
    if(!activeSection){if(previous){frame.contentWindow?.dispatchEvent(new Event('sb-infinity-leave'));window.scrollTo(0,0);}return;}
    if(cleanUI&&voiceOn&&get('lina').classList.contains('lina-live')&&!get('lina').classList.contains('lina-mini'))setLiveSize('mini');
    heading.textContent=contents.get(activeSection)[language];
    if(!frame.hasAttribute('src'))frame.src='/nexus/content.html?sb-section='+activeSection;
    if(!frameReady)return;
    const child=frame.contentDocument;
    if(child?.querySelector('.page.show')?.id===activeSection)frame.contentWindow?.dispatchEvent(new CustomEvent('sb-infinity-enter',{detail:{id:activeSection}}));
    if(child?.querySelector('.page.show')?.id!==activeSection)child?.querySelector('#tabs button[data-p="'+activeSection+'"]:not([data-sb-lab-shortcut])')?.click();
    applySectionTool(child);
    const entertainmentView=new URLSearchParams(location.hash.slice(1)).get('view');
    if(activeSection==='movies'&&entertainmentTabs.some(([id])=>id===entertainmentView)){
      frame.contentWindow?.dispatchEvent(new CustomEvent('sb-entertainment-view',{detail:{view:entertainmentView}}));
    }
    get('menu').close();
    document.querySelectorAll('dialog[open]:not(#lina)').forEach(dialog=>dialog.close());
    const program=new URLSearchParams(location.hash.slice(1)).get('program');
    const input=activeSection==='apps'&&program?.length<=100?child?.getElementById('q'):null;
    if(input){input.value=program;input.dispatchEvent(new Event('input',{bubbles:true}));}
    sectionsView.refresh({reset:previous!==activeSection});
    if(previous!==activeSection)sectionsView.jump();
    heading.focus({preventScroll:true});
  }
  frame.addEventListener('load',()=>{
    const child=frame.contentDocument;
    if(!child?.documentElement.classList.contains('nexus-section-page'))return;
    frameReady=true;
    sectionsView.connect(child);
    localizeMessageControls(document);
    frameLanguage();
    sectionsView.refresh();
    frame.contentWindow.addEventListener('sb-infinity-lina',event=>{const prompt=event.detail?.prompt;if(typeof prompt!=='string'||!prompt.trim()||prompt.length>1500)return;openAssistantEntry();get('chat-input').value=prompt;get('chat-input').focus();});
    frame.contentWindow.addEventListener('sb-page-opened',event=>{
      const slug=event.detail?.id;
      if(!activeSection||!contents.has(slug)||activeSection===slug)return;
      if(slug==='home'){location.hash='';return;}
      activeSection=slug;
      paintMenuCurrent(activeSection);
      paintPrimaryNav();
      heading.textContent=contents.get(slug)[language];
      replaceRoute(sectionURL(slug));
      myByte?.remember(heading.textContent,sectionURL(slug));myByte?.render();
      renderSectionNav();
      sectionsView.refresh({reset:true});
      sectionsView.jump();
    });
    child.addEventListener('change',event=>{
      const config=toolGroups[activeSection];
      if(!config||event.target.id!==config.select||!config.items.some(([id])=>id===event.target.value))return;
      if(activeSection==='health'&&event.target.value==='sb-speed'){
        if(!navigateStandalone(new URL('/nexus/speed-pro.html',location.origin)))location.assign('/nexus/speed-pro.html');
        return;
      }
      replaceRoute(toolURL(activeSection,event.target.value));
      renderSectionNav();
      sectionsView.refresh();
    });
    child.addEventListener('keydown',event=>{
      if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){
        event.preventDefault();
        cleanUI?.openSearch();
      }
    });
    child.addEventListener('click',event=>{
      preserveVoiceNavigation(event);
      const anchor=event.target.closest('a[href]');
      if(!anchor||anchor.hasAttribute('download')||event.defaultPrevented)return;
      const url=new URL(anchor.href,location.origin);
      if(url.origin===location.origin&&url.pathname==='/ai-assistant.html'){event.preventDefault();openAssistantEntry();return;}
      if(url.origin!==location.origin&&url.protocol==='https:'){
        anchor.target='_blank';anchor.rel='noopener noreferrer';return;
      }
      const slug=url.searchParams.get('sb-section')||new URLSearchParams(url.hash.slice(1)).get('section');
      if(url.origin===location.origin&&contents.has(slug)&&url.pathname==='/'){
        event.preventDefault();const params=new URLSearchParams(url.hash.slice(1));const next=new URLSearchParams({section:slug});const tool=params.get('tool')||url.searchParams.get('sb-tool');if(tool&&toolGroups[slug]?.items.some(([id])=>id===tool))next.set('tool',tool);location.hash=next.toString();
      }
    });
    syncSection();
  });
  function openLinkedPanel(){const id=location.hash.slice(1);if(id==='tools')show('tools');else if(id==='lina')openAssistantEntry();else if(['radar','menu','search','tasks','blackbox','my-byte'].includes(id))show(id);}
  function syncBrowserRoute(){
    if(heartPreview&&intelligencePath()&&/^#(?:section=|page=|home$)/.test(location.hash)){
      replaceRoute('/'+location.hash);
    }
    syncSection();openLinkedPanel();
  }
  window.addEventListener('hashchange',syncBrowserRoute);
  if(heartPreview)window.addEventListener('popstate',syncBrowserRoute);
  function setLanguage(next){
    language=next;
    document.documentElement.lang=next;
    document.documentElement.dir=next==='ar'?'rtl':'ltr';
    localize(next);
    renderProviderUsage();
    get('nexus-language').textContent=next==='ar'?'EN':'ع';
    get('nexus-language').setAttribute('aria-label',next==='ar'?'Switch to English':'التبديل إلى العربية');
    for(const item of document.querySelectorAll('[data-copy-en]')){
      const text=[...item.childNodes].find(node=>node.nodeType===Node.TEXT_NODE&&node.textContent.trim());
      if(!text)continue;
      item.dataset.copyAr??=text.textContent;
      text.textContent=next==='ar'?item.dataset.copyAr:item.dataset.copyEn;
    }
    localizeMessageControls(document);
    frameLanguage();
    sectionsView.refresh();
    if(activeSection)heading.textContent=contents.get(activeSection)[language];
    renderSectionNav();
  }
  get('nexus-language').onclick=()=>{
    const next=language==='ar'?'en':'ar';
    try{localStorage.setItem('directory_lang',next);}catch{}
    setLanguage(next);
  };
  setLanguage(language);
  const redirectedSection=new URL(location.href).searchParams.get('nexus-section');
  if(!location.hash&&contents.has(redirectedSection))replaceRoute(sectionURL(redirectedSection));
  syncSection();
  function show(id) {
    if(id==='tools'||id==='menu'){const only=id==='tools';menuDialog.classList.toggle('tools-only',only);for(const group of menuDialog.querySelectorAll('[data-menu-group]'))group.hidden=only&&group.dataset.menuGroup!=='tools';const title=get('menu-name');title.dataset.copyAr=only?'مركز الأدوات':'أقسام سعودي بايت';title.dataset.copyEn=only?'Tools center':'Explore Saudi Byte';title.textContent=say(title.dataset.copyAr,title.dataset.copyEn);id='menu';}
    if(id==='search'&&cleanUI){cleanUI.openSearch();return;}
    if(id==='lina'){openAssistantEntry();return;}
    const dialog = get(id);
    if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal();
    if(id==='menu')paintMenuOpen(dialog.open);
    if(id==='radar')updateRadar();
    if(id==='my-byte')myByte?.render();
    if (id==='tasks') { unread=0; taskBadge(); }
  }
  document.addEventListener('click', event => {
    const item = event.target.closest('button');
    if(item?.hasAttribute('data-live-entry')) {
      const parent=item.closest('dialog');
      if(parent&&parent.id!=='lina')parent.close();
      openAssistantEntry();
      return;
    }
    if (item?.dataset.panel) {
      const parent = item.closest('dialog');
      show(item.dataset.panel);
      if (parent && parent.id !== 'lina') parent.close();
    }
    if (item?.hasAttribute('data-close')) item.closest('dialog')?.close();
    const section = event.target.closest('a[href="/"], a[href^="/#section="]');
    if(section&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&!event.altKey&&event.button===0){
      event.preventDefault();
      get('menu').close();
      if(location.hash===section.hash)syncSection();else location.hash=section.hash;
    }
  });

  const tasks = [];
  const states = {running:'قيد التنفيذ',done:'اكتملت',failed:'تعذّرت',stopped:'توقفت'};
  const englishStates={running:'Running',done:'Completed',failed:'Failed',stopped:'Stopped'};
  get('nexus-language').addEventListener('click',()=>tasks.forEach(taskUI));
  const saveTask=taskHistory({get,node,states,privateMode:()=>get('lina-private').checked});
  function taskBadge() {
    const count = unread + tasks.filter(task => task.state === 'running').length;
    get('task-count').hidden = count === 0;
    get('task-count').textContent = count;
    cleanUI?.refresh();
  }
  function taskUI(task) {
    task.bar.value = task.percent;
    task.status.textContent = task.percent + '% · ' + (language==='en'?englishStates:states)[task.state] + (task.ended ? ' · '+Math.round((task.ended-task.began)/100)/10+say(' ث',' s') : '');
    task.stop.textContent=say('أوقف المهمة','Stop task');
    if(task.retry)task.retry.textContent=say('أعد المحاولة','Try again');
    task.stop.disabled = task.state !== 'running';
    if(task.retry)task.retry.hidden=!['failed','stopped'].includes(task.state);
    taskBadge();
  }
  function start(title, work, failed, retry) {
    const controller = new AbortController();
    const row = node('article', null, 'task');
    const task = {controller, row, state:'running', percent:0, bar:node('progress'), status:node('span'), stop:node('button','أوقف المهمة')};
    const rememberTask=!get('lina-private').checked;
    task.began=performance.now();
    const {signal} = controller;
    task.bar.max = 100;
    task.bar.setAttribute('aria-label', title);
    task.stop.type = 'button';
    task.stop.onclick = () => {
      controller.abort();
      task.state = 'stopped';
      task.ended=performance.now();
      taskUI(task);
      get('task-message').textContent = say('أوقفت مهمة ','Stopped: ') + title;
      failed?.(true);
    };
    row.append(node('strong',title),task.bar,task.status,task.stop);
    if(retry){
      task.retry=node('button','أعد المحاولة');
      task.retry.type='button';
      task.retry.onclick=retry;
      row.append(task.retry);
    }
    get('task-list').prepend(row);
    get('task-message').textContent = say('بدأت مهمة ','Started: ') + title;
    tasks.unshift(task);
    const prune = tasks.findLastIndex((record, i) => i >= 20 && record.state !== 'running');
    if (prune >= 0) tasks.splice(prune,1)[0].row.remove();
    taskUI(task);
    const progress = (complete, total) => {
      signal.throwIfAborted();
      task.percent = Math.max(task.percent, Math.min(99, Math.floor(100 * complete / total)));
      taskUI(task);
    };
    task.settled=Promise.resolve().then(() => work({signal, progress})).then(() => {
      if (signal.aborted) return;
      task.state = 'done';
      task.ended=performance.now();
      task.percent = 100;
      if(!get('tasks').open)unread++;
      get('task-message').textContent = say('اكتملت مهمة ','Completed: ') + title;
    }).catch(error => {
      if (signal.aborted) return;
      task.state = 'failed';
      task.ended=performance.now();
      row.append(node('span',String(error?.message||'تعذّر التنفيذ').slice(0,150)));
      if(!get('tasks').open)unread++;
      get('task-message').textContent = say('تعذّرت مهمة ','Failed: ') + title;
      failed?.(false,error);
    }).finally(() => {
      taskUI(task);
      if(rememberTask)saveTask(title,task.state);
    });
    return task;
  }

  async function request(path, signal, options) {
    const resp = await fetch(path, {...options,signal:AbortSignal.any([signal, AbortSignal.timeout(27000)])});
    observeProvider(resp);
    if(!resp.ok&&!get('lina-private').checked&&/^\/api\/sb-ai-/.test(path)){providerError=resp.status;cleanUI?.refresh();}
    if (!resp.ok) {
      const details=await resp.json().catch(()=>null);
      throw Error(details?.error||String(resp.status));
    }
    return resp.json();
  }

  let activeScan, lastHealthCheck;
  function renderHealthTime(){
    if(!lastHealthCheck)return;
    const time=get('health-time');
    time.hidden=false;
    time.dateTime=lastHealthCheck.toISOString();
    time.textContent=new Intl.DateTimeFormat(say('ar-SA','en-SA'),{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Riyadh'}).format(lastHealthCheck);
  }
  get('nexus-language').addEventListener('click',renderHealthTime);
  function scan(openReport=true) {
    if(openReport)show('health');
    if(activeScan?.state==='running')return activeScan;
    const output=get('health-result'), state=get('health-state');
    const reportControls=['view-health','health-to-lina','health-to-box'];
    const showReport=available=>{for(const id of reportControls)get(id).disabled=!available;};
    get('scan').disabled=get('scan-again').disabled=true;
    for(const id of ['cores','memory','gpu','health-connection'])get(id).textContent='—';
    showReport(false);
    lastHealthCheck=null;
    get('health-time').hidden=true;
    output.textContent=state.textContent=say('جارٍ الفحص…','Running check…');
    let done=0;
    activeScan=start(say('فحص المتصفح والاتصال','Browser and connection check'),async({signal,progress})=>{
      const tick=()=>progress(++done,7);
      const render=(id,value)=>{get(id).textContent=value;tick();};
      const unavailable=say('غير متاح','Unavailable');
      render('cores',navigator.hardwareConcurrency?navigator.hardwareConcurrency+say(' خيوط',' threads'):unavailable);
      render('memory',navigator.deviceMemory?'≈ '+navigator.deviceMemory+' GB':unavailable);
      const context=document.createElement('canvas').getContext('webgl');
      render('gpu',context?say('WebGL متاح','WebGL available'):unavailable);
      context?.getExtension('WEBGL_lose_context')?.loseContext();
      const estimate=await navigator.storage?.estimate?.().catch(()=>null);
      signal.throwIfAborted();
      tick();
      const times=[];
      for(let i=0;i<3;i++){
        try{
          const began=performance.now();
          await request('/api/nexus?kind=ping',AbortSignal.any([signal,AbortSignal.timeout(4500)]),{cache:'no-store'});
          times.push(Math.round(performance.now()-began));
        }catch{signal.throwIfAborted();}
        tick();
      }
      const sorted=[...times].sort((a,b)=>a-b);
      const median=sorted.length?Math.round((sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.floor(sorted.length/2)])/2):null;
      get('health-connection').textContent=median===null?unavailable:median+' ms';
      lastHealthCheck=new Date();
      renderHealthTime();
      state.textContent=say('اكتمل الفحص','Check complete');
      const rows=[
        say('المعالج: ','CPU: ')+get('cores').textContent,
        say('الذاكرة التقريبية: ','Estimated memory: ')+get('memory').textContent,
        say('الرسومات: ','Graphics: ')+get('gpu').textContent,
        say('تخزين الموقع: ','Site storage: ')+(Number.isFinite(estimate?.usage)?(estimate.usage/1048576).toFixed(1)+' MB':unavailable),
        times.length?say('زمن الطلب إلى سعودي بايت: ','Round trip to Saudi Byte: ')+times.join(say('، ', ', '))+' ms · '+times.length+'/3':
          say('تعذّر قياس زمن الاتصال.','Latency could not be measured.'),
        median===null?'':say('وسيط زمن الاتصال: ','Median round trip: ')+median+' ms',
        say('النطاق: مؤشرات المتصفح والاتصال فقط. حرارة القطع واستخدام النظام محميان خارج المتصفح.',
          'Scope: browser capabilities and connection only. Hardware temperatures and system utilization are outside browser access.'),
        lastHealthCheck.toISOString()
      ];
      output.textContent=rows.filter(Boolean).join('\n');
      showReport(true);
    },stopped=>{
      output.textContent=state.textContent=stopped?say('أوقفت الفحص.','Check stopped.'):say('تعذّر الفحص.','Check failed.');
    });
    activeScan.settled.finally(()=>{get('scan').disabled=get('scan-again').disabled=false;});
    return activeScan;
  }
  get('lina').addEventListener('lina-confirmed-device-tool',event=>{
    const detail=event.detail;
    if(detail?.tool==='browser-check'){
      const task=scan(false);
      detail.result=task.settled.then(()=>task.state==='done'?get('health-result').textContent:null);
    }else if(detail?.tool==='crash-diagnosis'){
      show('blackbox');
    }
  });
  get('scan').onclick=()=>scan(false);
  get('scan-again').onclick=()=>scan();
  get('health-to-box').onclick=()=>{
    const report=get('health-result').textContent;
    if(!lastHealthCheck||!report)return;
    get('health').close();
    show('blackbox');
    analyzeLog(new File([report],'nexus-health.txt',{type:'text/plain'}),[':','/3','webgl']);
  };

  function download(text,name,type='text/plain;charset=utf-8') {
    const url = URL.createObjectURL(new Blob([text],{type}));
    const a = link('',url);
    a.download = name;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
  }

  let codeJob;
  get('code-form').onsubmit = event => {
    event.preventDefault();
    if (codeJob?.state==='running')return;
    const input=get('code-input').value;
    const output=get('code-result');
    const save=get('export-code');
    save.hidden=true;
    codeJob=start('فحص الملف النصي',({signal,progress})=>{
      signal.throwIfAborted();
      const json=get('code-type').value==='json';
      const summary='عدد الأسطر: '+input.split(/\r?\n/).length+' · أحرف: '+input.length;
      progress(1,2);
      let content=input;
      if (json) {
        try{content=JSON.stringify(JSON.parse(input),null,2);}
        catch{output.textContent='JSON غير صالح. راجع الفواصل والأقواس وعلامات الاقتباس.';throw Error('invalid JSON');}
      }
      output.textContent=summary+(json?'\nJSON صالح\n'+content.slice(0,5000):'');
      save.hidden=false;
      save.onclick=()=>download(content,json?'saudi-byte.json':'saudi-byte.txt',json?'application/json':'text/plain;charset=utf-8');
    },stopped=>{if(stopped)output.textContent='أوقف الفحص.';});
  };

  const report = get('log-result');
  let logJob;
  get('log-file').onchange = () => {
    if (get('log-file').files[0]?.name === 'saudi-byte-browser.log') {
      get('log-filter').value = 'domain|browser language|tab loading state';
    }
  };
  get('blackbox-form').onsubmit = event => {
    event.preventDefault();
    analyzeLog(get('log-file').files[0]);
  };
  function analyzeLog(file,selectedFilters){
    if(logJob?.state==='running')return;
    get('export-log').hidden=true;get('blackbox-to-lina').disabled=true;
    const filters=selectedFilters||get('log-filter').value.toLowerCase().split('|').map(term=>term.trim()).filter(Boolean).slice(0,12);
    if (!file || file.size < 1 || file.size > 8*1024*1024 || !filters.length || !/\.(txt|log|csv|json)$/i.test(file.name)) {
      report.textContent = say('اختر ملفًا نصيًا مدعومًا حتى 8 ميغابايت وأدخل كلمة بحث.','Choose a supported text file up to 8 MB and enter a search term.');
      return;
    }
    get('export-log').hidden = true;
    report.textContent = say('جارٍ قراءة الملف…','Reading the file…');
    logJob = start(say('تحليل سجل محلي','Analyze local log'), async ({signal,progress}) => {
      const stream = file.stream().getReader();
      const abortRead = () => { void stream.cancel().catch(()=>{}); };
      signal.addEventListener('abort',abortRead,{once:true});
      const decoder = new TextDecoder();
      const lines = [], signatures=new Map();
      let pending = '', bytes = 0, lineNumber = 0, matches = 0;
      const inspect = line => {
        lineNumber++;
        const lower = line.toLowerCase();
        for(const match of identify(line.slice(0,12000)))signatures.set(match.id,match);
        if (!filters.some(filter=>lower.includes(filter))) return;
        if (++matches <= 100) lines.push(lineNumber + ': ' + line.slice(0,600));
      };
      try {
        for (;;) {
          signal.throwIfAborted();
          const {done,value} = await stream.read();
          signal.throwIfAborted();
          if (done) break;
          bytes += value.byteLength;
          const chunks = (pending + decoder.decode(value,{stream:true})).split('\n');
          pending = chunks.pop();
          for (const chunk of chunks) inspect(chunk);
          progress(bytes,file.size);
          await new Promise(resolve => setTimeout(resolve,0));
        }
        pending += decoder.decode();
        if (pending) inspect(pending);
        report.textContent = say('السطور المطابقة: ','Matching lines: ') + matches + say(' من ',' of ') + lineNumber + (matches>100?say(' (عرض أول 100)',' (showing the first 100)'):'') + '\n' + lines.join('\n')+'\n\n'+say('التشخيص الأولي (ليس سببًا مؤكدًا):','Initial diagnosis (not a confirmed cause):')+'\n'+diagnosis([...signatures.keys()].join('\n'),language==='en');
        get('export-log').hidden = false;get('blackbox-to-lina').disabled=false;
      } finally {
        signal.removeEventListener('abort',abortRead);
        stream.releaseLock();
      }
    }, stopped => { report.textContent = stopped ? say('أوقف تحليل السجل.','Log analysis stopped.') : say('تعذّر فتح السجل.','Could not open the log.'); });
  }
  get('export-log').onclick = () => download(report.textContent,'black-box-byte-report.txt');

  let radarJob, searchJob;
  const radarStatus = {none:'تعمل بصورة طبيعية',minor:'اضطراب جزئي',major:'اضطراب واسع',critical:'عطل حرج',maintenance:'صيانة',unavailable:'تعذّر الاتصال بالمصدر'};
  const radarStatusEn={none:'Operational',minor:'Minor disruption',major:'Major disruption',critical:'Critical outage',maintenance:'Maintenance',unavailable:'Source unavailable'};
  let currentRadarState='';
  function radarState(items){
    const available=items.filter(item=>item.status!=='unavailable');
    serviceSummary={total:items.length,operational:available.filter(item=>item.status==='none').length,available:available.length};
    cleanUI?.refresh();
    return JSON.stringify(items.map(({name,status})=>[name,status]));
  }
  let radarData=null;
  function renderRadar(data){
    const list=get('radar-results'), states=language==='en'?radarStatusEn:radarStatus;
    const rows=data.items.map(item=>{
      const row=node('li',null,'radar-service');row.dataset.state=item.status;
      const top=node('div',null,'radar-service-top');
      const icon=menuIcon(item.group==='gaming'?'i-game':'i-tv-menu');
      top.append(icon,node('strong',item.name));row.append(top);
      if(item.detail)row.append(node('small',item.detail,'radar-detail'));
      const status=node('span',states[item.status]||states.unavailable,'radar-indicator');
      row.append(status);
      const source=external({title:say('المصدر الرسمي ↗','Official source ↗'),url:item.url});
      if(source)row.append(source);
      return row;
    });
    list.replaceChildren(...rows);
    const known=data.items.filter(i=>i.status!=='unavailable'), ok=known.filter(i=>i.status==='none').length;
    const summary=get('radar-summary');
    summary.replaceChildren(
      node('span',say('تعمل: ','Operational: ')+ok,'radar-count-good'),
      node('span',say('اضطرابات: ','Disruptions: ')+(known.length-ok),'radar-count-issue'),
      node('span',say('غير متحقق: ','Unknown: ')+(data.items.length-known.length),'radar-count-unknown')
    );
    const refs=get('radar-references');
    refs.replaceChildren(...(data.references||[]).map(item=>{
      const row=node('li',null,'radar-reference');
      const a=external({title:item.name,url:item.url});
      if(a)row.append(menuIcon(item.group==='gaming'?'i-game':'i-tv-menu'),a);
      row.append(node('small',item.source==='community'?say('مصدر مستقل','Community source'):say('صفحة الحالة الرسمية','Official status page')));
      return row;
    }));
    const time=new Intl.DateTimeFormat(say('ar-SA','en-SA'),{timeStyle:'short',dateStyle:'short',timeZone:'Asia/Riyadh'}).format(new Date(data.checkedAt));
    get('radar-time').textContent=say('آخر تحقق: ','Last checked: ')+time;
  }
  function updateRadar() {
    if(radarJob?.state==='running')return radarJob;
    const list=get('radar-results');
    if(!radarData)list.replaceChildren(node('li',say('جارٍ طلب الحالة…','Checking service status…')));
    radarJob=start(say('تحديث رادار الألعاب','Refresh gaming radar'),async ({signal,progress})=>{
      const data=await request('/api/nexus?kind=radar',signal);
      radarData=data;renderRadar(data);
      currentRadarState=radarState(data.items);
      progress(data.items.length,data.items.length);
    },stopped=>{
      if(!radarData)list.replaceChildren(node('li',stopped?say('أوقف تحديث الحالة.','Status check stopped.'):say('تعذّر تحميل الحالة.','Could not load service status.')));
      else get('radar-time').textContent=say('لم ينجح التحديث؛ النتائج السابقة قديمة.','Refresh failed; previous results may be stale.');
    });
    return radarJob;
  }
  get('refresh-radar').onclick=updateRadar;
  get('nexus-language').addEventListener('click',()=>{if(radarData)renderRadar(radarData);});
  let radarWatch, radarSnapshot='';
  get('radar-watch').onchange=()=>{
    radarWatch?.abort();
    const toggle=get('radar-watch');
    if(!toggle.checked)return;
    const controller=new AbortController();
    radarWatch=controller;
    radarSnapshot=currentRadarState;
    let timer;
    const schedule=()=>{timer=setTimeout(check,60000);};
    async function check(){
      try{
        if(document.hidden||navigator.onLine===false)return;
        if(get('radar').open){
          const job=updateRadar();
          await job.settled;
          if(job.state!=='done')return;
        }else{
          const data=await request('/api/nexus?kind=radar',controller.signal);
          if(!data.items.some(item=>item.status!=='unavailable'))return;
          currentRadarState=radarState(data.items);
        }
        if(controller.signal.aborted)return;
        if(radarSnapshot&&radarSnapshot!==currentRadarState){
          unread++;
          get('task-message').textContent=say('ترصد GLOBAL RADAR تغيّرًا في حالة إحدى الخدمات.','GLOBAL RADAR detected a service status change.');
          taskBadge();
        }
        radarSnapshot=currentRadarState;
      }catch{}finally{if(!controller.signal.aborted)schedule();}
    }
    controller.signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
    schedule();
  };
  attachOmniTools({get,node,download,request,start,external});
  get('search-form').onsubmit = event => {
    event.preventDefault();
    if (searchJob?.state === 'running') return;
    const q = get('search-query').value.trim();
    const list = get('search-results');
    const exportSearch=get('omni-export-search');
    const compare=get('omni-compare-research');
    if (!q) return;
    const research=get('omni-research').checked;
    exportSearch.hidden=true;
    compare.hidden=true;
    list.replaceChildren(node('li',say('جارٍ البحث…','Searching…')));
    searchJob = start(research?'بحث في المصادر العامة':'البحث في ويكيبيديا',async ({signal,progress}) => {
      const data = await request('/api/nexus?kind='+(research?'research':'search')+'&q='+encodeURIComponent(q),signal);
      const items = data.items.map(row=>({row,a:external(row)})).filter(entry=>entry.a);
      const sources=data.sources?.map(entry=>entry.name+' · '+(entry.ok?say('أجاب','Responded'):say('تعذّر الوصول','Unavailable')))||['Wikipedia'];
      progress(1,2);
      const rows=items.map(({a,row})=>{
        const li=node('li');li.append(a);
        if(row.source)li.append(' · '+row.source+(row.date?' · '+row.date:''));
        if(row.excerpt){const excerpt=node('p',row.excerpt,'research-excerpt');excerpt.dir='auto';li.append(excerpt);}
        return li;
      });
      if(research)rows.push(node('li',sources.join(' | ')));
      if(!items.length)rows.unshift(node('li',say('لا توجد نتائج من المصادر المتاحة لهذا الطلب.','No results from the selected sources.')));
      list.replaceChildren(...rows);
      exportSearch.hidden=!items.length;
      exportSearch.onclick=()=>download(
        ['بحث: '+q,'وقت الجلب: '+(data.checkedAt||new Date().toISOString()),'تتضمن هذه النتائج مقتطفات حين يوفرها المصدر. افتح الروابط لمراجعة المحتوى الكامل.',...sources,...items.map(({row,a},i)=>(i+1)+'. '+a.textContent+' '+(row.date||'')+'\n'+a.href+(row.excerpt?'\n'+row.excerpt:''))].join('\n'),
        'nexus-research.txt'
      );
      const excerpts=items.filter(({row})=>row.excerpt);
      compare.hidden=!research||excerpts.length<2;
      compare.onclick=()=>{
        const reading=excerpts.slice(0,6).map(({row,a},i)=>'['+(i+1)+'] '+a.textContent+' — '+row.source+'\n'+a.href+'\n'+row.excerpt).join('\n\n');
        attachLocalReport('الموضوع: '+q+'\n'+reading,'search','research-excerpts.txt');
        get('lina-mode').value='deep';
        get('chat-input').value='قارني المقتطفات المرفقة، وانسبي الادعاءات إلى أرقام المصادر. افصلي الاتفاق والاختلاف، وحددي ما تعجز المقتطفات عن إثباته.';
      };
    }, stopped => list.replaceChildren(node('li',stopped?say('أوقف البحث.','Search stopped.'):say('تعذّر البحث في المصادر.','Could not search the selected sources.'))),()=>{
      if(searchJob?.state==='running')return;
      get('search-query').value=q;
      get('omni-research').checked=research;
      show('search');
      get('search-form').requestSubmit();
    });
  };

  const endpoints = {
    anime: ['/api/sb-anime-catalog',data => (data.data?.newest?.media||data.data?.trending?.media||[]).map(item => ({
      title:item.title?.english||item.title?.romaji,url:item.siteUrl,image:item.coverImage?.large||item.coverImage?.medium
    }))],
    cinema: ['/api/sb-cinema-catalog?type=movie',data=>data.items],
    games: ['/api/sb-steam-catalog?path=%2Fapi%2Ffeaturedcategories%2F&l=arabic',data=>(data.specials?.items||[]).filter(item=>Number(item.discount_percent)>0)
      .filter(item=>Number.isSafeInteger(Number(item.id))&&Number(item.id)>0)
      .map(item => ({
        title:item.name+' · '+(item.final_price===0?'مجاني':'−'+Number(item.discount_percent)+'%'),
        url:'https://store.steampowered.com/app/'+Number(item.id)+'/',
        image:'https://cdn.cloudflare.steamstatic.com/steam/apps/'+Number(item.id)+'/library_600x900.jpg',
        fallback:item.large_capsule_image||item.small_capsule_image
      }))]
  };
  function poster(item) {
    const a=external(item);
    if(!a)return null;
    a.className='poster';
    const caption=node('span',a.textContent,'poster-caption');
    caption.title=caption.textContent;
    const img=node('img');
    img.alt='';
    img.loading='lazy';
    const missing=node('span','—','art-empty');
    const image=external({url:item.image,title:'صورة'});
    let fallback=external({url:item.fallback,title:'صورة'});
    if(image){
      img.onerror=()=>{
        if(fallback) {
          img.src=fallback.href;
          fallback=null;
        } else img.replaceWith(missing);
      };
      img.src=image.href;
    }
    a.replaceChildren(image?img:missing,caption);
    return a;
  }
  function showCatalogue(card) {
    const [path,normalize]=endpoints[card.dataset.catalogue];
    const container=card.querySelector('.posters');
    const load=(url,convert)=>fetch(url,{signal:AbortSignal.timeout(10500)}).then(result=>{if(!result.ok)throw Error('upstream');return result.json()}).then(data=>convert(data)||[]);
    const combined=card.dataset.catalogue==='cinema';
    const request=combined?Promise.allSettled([load(path,normalize),load('/api/sb-cinema-catalog?type=series',normalize),load(...endpoints.anime)]).then(results=>{const lists=results.filter(x=>x.status==='fulfilled').map(x=>x.value);if(!lists.length)throw Error('upstream');const mixed=[];for(let i=0;i<24;i++)for(const list of lists)if(list[i])mixed.push(list[i]);return [...new Map(mixed.map(x=>[x.url,x])).values()]}):load(path,normalize);
    request.then(data=>{
      const rows=data.slice(0,combined?60:24).filter(item=>external(item));
      for(const item of rows)localSearchItems.set(item.url,{title:item.title,href:item.url});
      cleanUI?.localResults();
      if(!rows.length){
        container.replaceChildren(node('p','لا توجد عناصر من المصدر الآن.'));
        return;
      }
      const frame=node('div',null,'carousel-frame');
      const previous=node('button','›','catalogue-arrow');
      const next=node('button','‹','catalogue-arrow');
      previous.type=next.type='button';
      previous.setAttribute('aria-label','العناصر السابقة');
      next.setAttribute('aria-label','العناصر التالية');
      let offset=0;
      const pageSize=4;
      function render() {
        const end=Math.min(rows.length,offset+pageSize);
        container.replaceChildren(...rows.slice(offset,end).map(poster));
        previous.disabled=offset===0;
        next.disabled=end===rows.length;
      }
      previous.addEventListener('click',()=>{if(offset>0){offset-=pageSize;render();}});
      next.addEventListener('click',()=>{if(offset+pageSize<rows.length){offset+=pageSize;render();}});
      container.replaceWith(frame);
      frame.append(previous,container,next);
      render();
    }).catch(()=>container.replaceChildren(node('p','المصدر غير متاح الآن. يمكنك فتح القسم.')));
  }
  const catalogueCards = document.querySelectorAll('[data-catalogue]');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries=>entries.forEach(({isIntersecting,target})=>{
      if (!isIntersecting) return;
      observer.unobserve(target);
      showCatalogue(target);
    }),{rootMargin:'160px'});
    catalogueCards.forEach(card=>observer.observe(card));
  } else catalogueCards.forEach(showCatalogue);

  const chat = get('chat'), memoryKey = 'nexus-omni-chat-1';
  const recognizer = window.SpeechRecognition || window.webkitSpeechRecognition;
  let turns = [], omniTask, capabilities, voiceOn = false, recognition, voiceWaiting = false, voiceTimer = 0;
  try {
    const saved = JSON.parse(localStorage.getItem(memoryKey)||'null');
    if (Array.isArray(saved)) {
      turns = cleanTurns(saved);
      get('remember').checked = true;
    }
  } catch {}
  function remember() {
    if(get('lina-private').checked)return;
    try {
      if(get('remember').checked)localStorage.setItem(memoryKey,JSON.stringify(turns));
      else localStorage.removeItem(memoryKey);
    }catch{}
  }
  function playChatMessage(line,button){
    if(manualSpeech===button){cancelPlayback();voiceWaiting=false;queueListening();return;}
    reply(line.textContent,false,button);
  }
  function renderTurn(role,text,recordTime=false) {
    appendMessage(chat,'lina',role,text,{onListen:playChatMessage,recordTime});
  }
  chat.addEventListener('sbi-play-message',event=>playChatMessage(event.detail.line,event.detail.button));
  for (const turn of turns) renderTurn(turn.role,turn.text);
  const preferencesKey='nexus-omni-preferences-v1';
  const preferenceIds=['lina-tone','voice-language','lina-translate','lina-rate','lina-saudi-voice'];
  function savePreferences(){
    if(get('lina-private').checked)return;
    try{
      if(get('remember').checked)localStorage.setItem(preferencesKey,JSON.stringify(Object.fromEntries(preferenceIds.map(id=>[id,get(id).value]))));
      else localStorage.removeItem(preferencesKey);
    }catch{}
  }
  if(get('remember').checked){
    try{
      const preferences=JSON.parse(localStorage.getItem(preferencesKey)||'{}');
      for(const id of preferenceIds)if([...get(id).options].some(option=>option.value===preferences[id]))get(id).value=preferences[id];
    }catch{}
  }
  for(const id of preferenceIds)get(id).addEventListener('change',savePreferences);
  get('remember').onchange=()=>{remember();savePreferences();};
  function addTurn(role,text) {
    renderTurn(role,text,true);
    turns=[...turns,{role,text:text.slice(0,1500)}].slice(-40);
    remember();
  }
  get('forget').onclick=()=>{
    if(omniTask?.state==='running')omniTask.stop.click();
    typedSiteRequest?.abort();typedSiteContext=undefined;
    turns=[];previousTurns=undefined;chat.replaceChildren();get('remember').checked=false;
    get('lina-clear-attachment').click();
    releaseImages();archive.resetSelection();
    try{localStorage.removeItem(memoryKey);localStorage.removeItem(preferencesKey);}catch{}
  };
  const cloudStatus=fetch('/api/nexus?kind=capabilities',{signal:AbortSignal.timeout(5500)}).then(r=>r.ok?r.json():null).then(value=>{
    capabilities=value;
    cloudReady=Boolean(value?.assistant);
    cleanUI?.refresh();
    get('cloud').disabled=!value?.assistant;
    get('lina-free-fallback').disabled=!value?.fallback;
    renderCloudNote();
  }).catch(()=>{cloudReady=false;cleanUI?.refresh();renderCloudNote();});
  function renderCloudNote(){
    get('cloud-note').textContent=cloudReady===null?say('جارٍ التحقق من اتصال المزوّد…','Checking provider availability…'):
      cloudReady?say('المزوّد مهيّأ. الطلبات والمرفقات المختارة تُرسل بموافقتك.','The provider is configured. Your requests and selected attachments are sent with your consent.'):
        say('أدوات المتصفح متاحة. تعذّر التحقق من توفر المزوّد.','Browser tools are available. Could not verify provider availability.');
  }

  const attachment = get('attachment');
  let mediaFileUrl='';
  function releasePreview() {
    get('attachment-preview').replaceChildren();
    if(mediaFileUrl)URL.revokeObjectURL(mediaFileUrl);
    mediaFileUrl='';
  }
  window.addEventListener('pagehide',releasePreview);
  let snapshotCapture, captureEpoch=0;
  function clearCapture() {
    captureEpoch++;
    snapshotCapture?.getTracks().forEach(track=>track.stop());
    snapshotCapture=undefined;
  }
  async function captureSnapshot(kind){
    const method=kind==='screen'?'getDisplayMedia':'getUserMedia';
    if(!navigator.mediaDevices?.[method]||!globalThis.DataTransfer){
      get('attachment-note').value='هذا المتصفح لا يسمح بهذا الالتقاط. يمكنك اختيار صورة يدويًا.';
      return;
    }
    const context=kind==='screen'?'الشاشة':'الكاميرا';
    if(!confirm('التقاط صورة واحدة من '+context+'؟ تبقى محليًا إلى أن توافق على إرسالها.'))return;
    clearCapture();
    const session=captureEpoch;
    const video=node('video');video.muted=true;video.playsInline=true;
    try{
      const stream=await navigator.mediaDevices[method]({video:true,audio:false});
      if(session!==captureEpoch){stream.getTracks().forEach(track=>track.stop());return;}
      snapshotCapture=stream;
      const ready=waitMedia(video,'loadeddata',AbortSignal.timeout(8000));
      video.srcObject=stream;
      await ready;
      if(session!==captureEpoch)return;
      const canvas=node('canvas');
      const scale=Math.min(1,1280/video.videoWidth);
      canvas.width=Math.round(video.videoWidth*scale);
      canvas.height=Math.round(video.videoHeight*scale);
      canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);
      const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.83));
      if(session!==captureEpoch||!image)return;
      const transfer=new DataTransfer();
      transfer.items.add(new File([image],'nexus-snapshot.jpg',{type:'image/jpeg'}));
      attachment.files=transfer.files;
      attachment.dispatchEvent(new Event('change'));
    }catch{
      if(session===captureEpoch)get('attachment-note').value='لم تُلتقط الصورة. راجع الإذن أو اختر صورة يدويًا.';
    }finally{
      video.srcObject=null;
      if(session===captureEpoch)clearCapture();
    }
  }
  get('lina-camera').onclick=()=>{void captureSnapshot('camera');};
  get('lina-screen').onclick=()=>{void captureSnapshot('screen');};
  get('lina-clear-attachment').onclick=()=>{clearCapture();attachment.value='';attachment.dispatchEvent(new Event('change'));};
  function attachLocalReport(text, dialog, name){
    if(!text||!globalThis.DataTransfer)return;
    const transfer=new DataTransfer();
    transfer.items.add(new File([text.slice(0,20000)],name,{type:'text/plain'}));
    attachment.files=transfer.files;
    attachment.dispatchEvent(new Event('change'));
    get(dialog).close();
    show('lina');
    if(get('lina').classList.contains('lina-live')&&!get('lina').classList.contains('lina-writing'))get('lina-write').click();
    get('lina-mode').value='vision';
    get('chat-input').value='حللي التقرير واذكري القياسات الفعلية والخطوات الآمنة التالية.';
  }
  get('health-to-lina').onclick=()=>{if(activeScan?.state==='done')attachLocalReport(
    get('health-result').textContent+'\n'+['cores','memory','gpu','storage'].map(id=>get(id).previousElementSibling.textContent+': '+get(id).textContent).join('\n'),
    'health','browser-health.txt');};
  get('blackbox-to-lina').onclick=()=>{if(!get('export-log').hidden)attachLocalReport(get('log-result').textContent,'blackbox','blackbox-report.txt');};
  mountBlackbox({get,node,say,download,external,
    openReport:text=>attachLocalReport(text,'blackbox','diagnosis.txt'),
    openImage:file=>{
      if(!globalThis.DataTransfer){get('bb-image-status').textContent=say('افتح لينا وأرفق الصورة يدويًا؛ المتصفح لا يدعم نقل المرفق.','Open Lina and attach the image manually; this browser cannot transfer the attachment.');return;}
      try{const transfer=new DataTransfer();transfer.items.add(file);attachment.files=transfer.files;attachment.dispatchEvent(new Event('change'));get('blackbox').close();show('lina');get('lina-mode').value='vision';get('chat-input').value=say('اقرئي رمز الخطأ الظاهر فقط، واشرحي معناه واقترحي خطوات آمنة. إذا كان النص غير واضح اطلبي صورة أوضح ولا تفترضي السبب.','Read the visible error code only, explain its meaning and suggest safe steps. If unreadable, ask for a clearer image; do not assume the cause.');}catch{get('bb-image-status').textContent=say('تعذر نقل المرفق؛ أرفقه يدويًا في لينا.','Could not transfer attachment; attach it manually in Lina.');}
    }});


  get('lina-memory').onclick=()=>{
    const panel=get('lina-memory-panel');
    if(get('lina-private').checked){panel.hidden=true;return;}
    panel.hidden=!panel.hidden;
    if(!panel.hidden)get('lina-memory-value').value=JSON.stringify(turns,null,2);
  };
  const archive=conversationArchive({
    get,node,current:()=>turns,isPrivate:()=>get('lina-private').checked,
    enabled:()=>omniTask?.state!=='running',
    restore:value=>{
      if(voiceOn)stopVoice();
      turns=value;
      get('lina-clear-attachment').click();
      chat.replaceChildren();
      releaseImages();
      for(const turn of turns)renderTurn(turn.role,turn.text);
      get('lina-memory-value').value=JSON.stringify(turns,null,2);
      remember();
    }
  });
  get('lina-memory-save').onclick=()=>{
    try{
      if(get('lina-private').checked)return;
      const parsed=JSON.parse(get('lina-memory-value').value);
      if(!Array.isArray(parsed)||parsed.length>40||!parsed.every(turn=>['user','assistant'].includes(turn?.role)&&typeof turn.text==='string'&&turn.text.length<=1500))throw Error();
      turns=cleanTurns(parsed);
      chat.replaceChildren();
      releaseImages();
      for(const turn of turns)renderTurn(turn.role,turn.text);
      remember();
      get('lina-memory-panel').hidden=true;
    }catch{get('lina-state').textContent='سجل غير صالح. استخدم حتى 40 رسالة ولكل رسالة role وtext.';}
  };
  let previousTurns;
  get('lina-private').onchange=()=>{
    if(omniTask?.state==='running')omniTask.stop.click();
    if(get('lina-private').checked){
      previousTurns=turns.slice();
      turns=[];
      get('cloud').checked=false;
      get('lina-free-fallback').checked=false;
      get('lina-memory-panel').hidden=true;
      get('lina-clear-attachment').click();
      if(voiceOn)stopVoice('المحادثة الخاصة جاهزة. أعد تشغيل الصوت إذا رغبت.');
    }else{
      turns=previousTurns||[];
      previousTurns=undefined;
    }
    chat.replaceChildren();
    releaseImages();
    archive.paint();
    for(const turn of turns)renderTurn(turn.role,turn.text);
  };
  function addExport(text){
    const button=node('button','نزّل الرد','lina-action');
    button.type='button';
    button.onclick=()=>download(text,'lina-response.txt');
    chat.append(button);
  }

  function codeExport(text){
    const blocks=[...text.matchAll(/\x60\x60\x60([a-z0-9+#-]*)[^\n]*\n([\s\S]*?)\x60\x60\x60/gi)].slice(0,12);
    if(!blocks.length)return;
    const button=node('button','نزّل ملفات الكود ZIP','lina-action');
    button.type='button';
    button.onclick=async()=>{
      try{
        const {zipSync,strToU8}=await import('fflate');
        const extensions={js:'js',javascript:'js',ts:'ts',typescript:'ts',python:'py',py:'py',html:'html',css:'css',json:'json',sql:'sql',bash:'sh',sh:'sh'};
        const entries=Object.fromEntries(blocks.map(([,language,code],index)=>{
          const ext=Object.hasOwn(extensions,language.toLowerCase())?extensions[language.toLowerCase()]:'txt';
          return ['part-'+(index+1)+'.'+ext,strToU8(code.slice(0,6000))];
        }));
        entries['README.txt']=strToU8('Extracted code snippets from Lina Omni. Review before executing.\n');
        download(zipSync(entries),'nexus-code.zip','application/zip');
      }catch{get('lina-state').textContent='لم يُجهّز الأرشيف. يمكنك تنزيل الرد النصي.';}
    };
    chat.append(button);
  }
  const imageURLs=new Set();
  function releaseImages(){
    for(const url of imageURLs)URL.revokeObjectURL(url);
    imageURLs.clear();
  }
  window.addEventListener('pagehide',releaseImages);
  function requestCreativeImage(question,reference){
    if(omniTask?.state==='running')return;
    if(!capabilities?.image||!get('cloud').checked){
      reply(say('توليد الصور يحتاج مزوّدًا مفعّلًا وموافقتك على الإرسال.','Image generation requires an available provider and your consent.'));
      return;
    }
    if(reference&&(!capabilities.imageEdit||!['image/png','image/jpeg','image/webp'].includes(selectedMime(reference))||reference.size>1250000)){
      reply(say('اختر صورة PNG أو JPEG أو WebP بحجم لا يتجاوز 1.25 ميغابايت لاستخدامها في التعديل.','For editing, choose a PNG, JPEG, or WebP image up to 1.25 MB.'));
      return;
    }
    const consent=reference?say('إرسال وصف التعديل والصورة إلى Gemini للمراجعة وإلى Cloudflare للتعديل؟','Send the editing prompt and image to Gemini for review and Cloudflare for editing?'):
      say('إرسال وصف الصورة إلى Gemini للمراجعة وإلى Cloudflare للتوليد؟','Send the image prompt to Gemini for review and Cloudflare for generation?');
    if(!confirm(consent))return;
    voiceWaiting=voiceOn;
    if(voiceOn)setVoiceState('thinking');
    omniTask=start(reference?say('تعديل الصورة','Edit image'):say('توليد صورة لينا','Generate an image'),async({signal,progress})=>{
      progress(1,2);
      const payload={prompt:question,lang:'en',imageMode:true,consent:true,operation:reference?'edit':'generate'};
      if(reference){
        payload.attachmentConsent=true;
        payload.attachment={mime:selectedMime(reference),data:await base64(reference)};
      }
      signal.throwIfAborted();
      const response=await fetch('/api/sb-ai-image',{method:'POST',signal:AbortSignal.any([signal,AbortSignal.timeout(51000)]),headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      observeProvider(response);
      if(!response.ok){
        const reason=await response.json().catch(()=>null);
        if(!get('lina-private').checked){providerError=response.status;cleanUI?.refresh();}
        throw Error(reason?.error||'image_provider');
      }
      if(response.headers.get('content-type')?.split(';')[0]!=='image/jpeg')throw Error('image_provider');
      const picture=await response.blob();
      if(picture.size>3500000||picture.size<4)throw Error('image_size');
      const url=URL.createObjectURL(picture);
      imageURLs.add(url);
      if(imageURLs.size>6){const first=imageURLs.values().next().value;URL.revokeObjectURL(first);imageURLs.delete(first);}
      reply(reference?say('اكتمل تعديل الصورة. يمكنك تنزيل النتيجة.','The edit is complete. You can download the result.'):
        say('اكتمل توليد الصورة. يمكنك تنزيلها.','Your image is ready to download.'));
      const img=node('img',null,'lina-generated-image');
      img.src=url;img.alt=reference?say('الصورة المعدلة','Edited image'):say('صورة مولدة من وصفك','Image generated from your prompt');
      const save=node('button',say('نزّل الصورة','Download image'));save.type='button';
      save.onclick=()=>download(picture,'lina-generated.jpg','image/jpeg');
      const regenerate=node('button',reference?say('أعد التعديل','Edit again'):say('أعد التوليد','Generate again'));regenerate.type='button';
      regenerate.onclick=()=>requestCreativeImage(question,reference);
      chat.append(img,save,regenerate);
    },(stopped,error)=>{
      if(stopped){voiceWaiting=false;queueListening();return;}
      const notices={
        image_disabled:say('توليد الصور غير مهيأ في هذه النسخة.','Image generation is unavailable in this version.'),
        image_safety_unavailable:say('خدمة مراجعة الصور غير متاحة حاليًا.','The image review service is unavailable.'),
        image_blocked:say('تعذّر الموافقة على وصف الصورة.','The image request did not pass review.'),
        image_provider_auth:say('تعذّر الاتصال بحساب مزوّد الصور.','The image provider account could not be authorized.'),
        image_provider_busy:say('مزوّد الصور مشغول مؤقتًا.','The image provider is temporarily busy.'),
        image_provider_limit:say('بلغ مزوّد الصور حد الاستخدام.','The image provider usage limit was reached.')
      };
      reply(notices[error?.message]||say('تعذّر إنشاء الصورة لدى المزوّد. يمكنك إعادة المحاولة لاحقًا.','The image provider could not complete the request. Try again later.'));
    });
  }

  async function runLocalModel(question, history) {
    const engine=globalThis.LanguageModel;
    if(!engine?.create){
      reply('المتصفح هنا لا يوفر نموذجًا محليًا للمحادثة العامة.');
      return;
    }
    voiceWaiting=voiceOn;
    if(voiceOn)setVoiceState('thinking');
    omniTask=start('معالجة لينا المحلية',async({signal,progress})=>{
      const availability=await engine.availability();
      if(availability!=='available')throw Error('local_model_unavailable');
      signal.throwIfAborted();
      const session=await engine.create({signal,initialPrompts:[{role:'system',content:'You are Lina Omni. Answer directly in the language asked. Never claim that you accessed external data or executed actions.'}]});
      try{
        progress(1,2);
        const context=history.slice(-5).map(turn=>turn.role+': '+turn.text.slice(0,500)).join('\n');
        const answer=await session.prompt(context+'\nUser: '+question,{signal});
        signal.throwIfAborted();
        if(typeof answer!=='string'||!answer.trim())throw Error('empty response');
        reply(answer);
        addExport(answer);
      }finally{session.destroy();}
    },stopped=>{
      if(stopped){voiceWaiting=false;queueListening();return;}
      reply('لا يوجد نموذج متصفح مثبت وجاهز، أو تعذّر استدعاؤه. تظل أدوات الموقع متاحة.');
    });
  }

  attachment.onchange = async () => {
    get('lina-ocr').checked=false;
    get('lina-ocr-start').value='1';
    get('lina-ocr-choice').hidden=selectedMime(attachment.files[0]||{name:'',type:''})!=='application/pdf';
    const file = attachment.files[0], note = get('attachment-note');
    note.value = '';
    releasePreview();
    if (!file) return;
    if (file.size===0 || file.size>2000000) {attachment.value='';note.value='اختر ملفًا يصل إلى 2 ميغابايت.';return;}
    if (/^image\/(png|jpeg|webp)$/.test(file.type)) {
      try {
        const bitmap = await createImageBitmap(file);
        if (attachment.files[0]===file) note.value='أبعاد الصورة: '+bitmap.width+' × '+bitmap.height+' بكسل';
        bitmap.close();
      } catch { if (attachment.files[0]===file) note.value='تعذّر قراءة الصورة.'; }
    } else if (/^(audio|video)\//.test(file.type)) {
      const preview=node(file.type.startsWith('audio')?'audio':'video');
      mediaFileUrl=URL.createObjectURL(file);
      preview.src=mediaFileUrl;
      preview.controls=true;
      preview.preload='metadata';
      preview.onloadedmetadata=()=>{
        if(attachment.files[0]===file)note.value='المدة: '+Math.round(preview.duration)+' ثانية'+(preview.videoWidth?' · '+preview.videoWidth+' × '+preview.videoHeight:'');
      };
      preview.onerror=()=>{if(attachment.files[0]===file)note.value='المتصفح لا يدعم ترميز هذا الملف.';};
      note.value='معاينة الوسائط محلية.';
      get('attachment-preview').append(preview);
    } else if (/\.(txt|json|js|py|md|log)$/i.test(file.name)) {
      const text = await file.text();
      if (attachment.files[0]===file) note.value='الملف النصي: '+text.split(/\r?\n/).length+' سطر، '+text.length+' حرف';
    } else note.value='تم اختيار الملف. التحليل الدلالي يتطلب مزوّد وسائط.';
  };
  async function base64(blob) {
    const bytes=new Uint8Array(await blob.arrayBuffer());
    let string='';
    for(let i=0;i<bytes.length;i+=32768) string+=String.fromCharCode(...bytes.subarray(i,i+32768));
    return btoa(string);
  }
  function waitMedia(video,event,signal) {
    return new Promise((resolve,reject)=>{
      signal.throwIfAborted();
      function done(error) {
        video.removeEventListener(event,ready);
        video.removeEventListener('error',failed);
        signal.removeEventListener('abort',failed);
        error?reject(error):resolve();
      }
      const ready=()=>done();
      const failed=()=>done(Error('media_decode'));
      video.addEventListener(event,ready,{once:true});
      video.addEventListener('error',failed,{once:true});
      signal.addEventListener('abort',failed,{once:true});
    });
  }
  async function videoFrames(file, signal) {
    const scope=AbortSignal.any([signal,AbortSignal.timeout(9000)]);
    const url=URL.createObjectURL(file);
    const video=node('video');
    video.muted=true; video.playsInline=true; video.preload='auto';
    try {
      const loaded=waitMedia(video,'loadeddata',scope);
      video.src=url;
      await loaded;
      if (!Number.isFinite(video.duration)||video.duration<=0||!video.videoWidth) throw Error('media_decode');
      const canvas=node('canvas');
      canvas.width=480;canvas.height=3*Math.max(1,Math.min(300,Math.round(480*video.videoHeight/video.videoWidth)));
      const context=canvas.getContext('2d');
      if(!context)throw Error('media_decode');
      const rows=canvas.height/3;
      for(const [index,fraction] of [.15,.5,.85].entries()){
        const sought=waitMedia(video,'seeked',scope);
        video.currentTime=video.duration*fraction;
        await sought;
        context.drawImage(video,0,index*rows,480,rows);
      }
      return {mime:'image/jpeg',data:canvas.toDataURL('image/jpeg',.8).split(',')[1]};
    } finally {
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
    }
  }
  function selectedMime(file){
    if(/\.docx$/i.test(file.name))return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    if(/\.xlsx$/i.test(file.name))return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    return /\.(txt|json|js|py|md|log)$/i.test(file.name)?'text/plain':file.type.split(';')[0];
  }
  async function encodeAttachment(file,signal,language) {
    const mime=selectedMime(file);
    if(mime.startsWith('video/'))return videoFrames(file,signal);
    if(mime.startsWith('audio/')){
      const result=await request('/api/sb-ai-transcribe',signal,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({audio:await base64(file),mime,consent:true,language})});
      if(typeof result.text!=='string'||!result.text.trim())throw Error('no_transcription');
      return {mime:'text/plain',data:await base64(new Blob(['Audio transcription (possibly imperfect):\n'+result.text]))};
    }
    if (!['text/plain','image/png','image/jpeg','image/webp','application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'].includes(mime)) throw Error('attachment');
    return {mime,data:await base64(file)};
  }

  function route(question) {
    const search = question.match(/^(?:ابحث(?:ي)?(?:\s+(?:بالويب|في الإنترنت))?\s+(?:عن\s+)?|search(?:\s+for)?\s+)(.+)$/iu);
    if(search) return {label:'راجع البحث وأرسله',run:()=>{get('search-query').value=search[1].slice(0,120);show('search');}};
    if(/فحص (?:الجهاز|الاتصال)|صحة الجهاز|diagnostic/i.test(question))return {label:'افتح فحص الجهاز',run:()=>show('health'),execute:scan};
    if(/(?:الرادار|رادار|radar|حالة الخدمات)/i.test(question))return {label:'افتح GLOBAL RADAR',run:()=>show('radar'),execute:updateRadar};
    if(/workspace|رابط مشبوه|مساحة العمل|الروتين|قارن ترقية|أسعار ستيم|توافق القطع|تمارين حساب|رسالة العطل|معدل الإطارات/i.test(question))return {label:'افتح أدوات لينا',run:()=>show('omni-tools')};
    if(/(?:صندوق أسود|الصندوق الأسود|مركز تشخيص الأعطال|سجل الأعطال|black box|blackbox)/i.test(question))return {label:say('افتح مركز تشخيص الأعطال','Open crash diagnosis center'),run:()=>show('blackbox')};
    if(!heartPreview&&/محرر الأكواد|(?:حلل|نسّق|نسق|افحص)\s+json|code editor/i.test(question))return {label:'افتح محرر الأكواد',run:()=>show('workbench')};
    if(/(?:المهام|الإشعارات|notifications)/i.test(question))return {label:'افتح قائمة المهام',run:()=>show('tasks')};
    const requested = question.replace(/^(?:افتحي?|انتقلي? إلى|روح(?:ي)? إلى|open)\s+/iu,'');
    if (requested !== question) {
      const value=requested.toLowerCase();
      const section=sections.find(([key,ar,en])=>value===key||value===en.toLowerCase()||ar.includes(requested));
      if(section)return {label:say('افتح '+section[1],'Open '+section[2]),href:sectionURL(section[0])};
    }
    return null;
  }
  function appendAction(action) {
    if (action.href) {chat.append(link(action.label,action.href));return;}
    const button=node('button',action.label,'lina-action');
    button.type='button';
    button.onclick=action.run;
    chat.append(button);
  }

  function entertainmentHelp(question){
    if(!/(?:المشاهدة الرسمية|معلومات الأفلام|معلومات المسلسلات|معلومات الأنمي|أقسام الترفيه|اقسام الترفيه|official watch|movie information|series information|anime information|entertainment sections)/iu.test(question))return false;
    const query=question.replace(/^(?:افتحي?\s+|open\s+)/iu,'').replace(/[.!؟?]$/u,'').trim().toLowerCase();
    const exact=entertainmentTabs.find(([,ar,en])=>query===ar||query===en.toLowerCase());
    const respond=(ar,en)=>/\p{Script=Arabic}/u.test(question)?ar:en;
    const url=key=>{
      if(key==='anime'||key==='tv')return sectionURL(key);
      return sectionURL('movies')+(['movie','series','turkish'].includes(key)?'&view='+key:'');
    };
    if(exact&&['turkish','movie','series','anime','tv'].includes(exact[0])){
      const name=respond(exact[1],exact[2]);
      reply(respond('هذا رابط '+name+'.','Here is the link to '+name+'.'));
      const target=link(name,url(exact[0]));
      target.onclick=()=>get('lina').querySelector('[data-close]')?.click();
      chat.append(target);
      return true;
    }
    if(!/(?:أقسام الترفيه|اقسام الترفيه|الفرق|ترتيب|entertainment sections|difference|order|navigation)/iu.test(question))return false;
    const labels=entertainmentTabs.map(([,ar,en])=>respond(ar,en));
    reply(respond('ترتيب أقسام الترفيه هو: ','The entertainment sections are ordered as follows: ')+labels.join(respond('، ', ', '))+respond('. المشاهدة الرسمية تبدأ أولًا وتعرض مصادر التشغيل. أقسام المعلومات تعرض التفاصيل والتقييمات ومواعيد الإصدار.','. Official Watch opens first and lists playback sources. The information sections show details, ratings, and release dates.'));
    return true;
  }
  function watchIntent(question){
    if(/(?:أضيف مؤخر|آخر الإضافات|أحدث الحلقات|اخر الاضافات|احدث الحلقات|\brecently added\b|\blatest episodes\b)/iu.test(question))return 'recent';
    if(/(?:وش|ايش|إيش|ما هي|اعرض|أعرض|ابي|أبي|أبغى|ابغى|what|show|list).*(?:أفلام|افلام|مسلسلات|أنمي|انمي|anime|movies|series).*(?:متاح|موجود|المكتبة|الموقع|available|library)/iu.test(question))return 'catalogue';
    return '';
  }
  async function answerFromWatch(intent) {
    try{
      const response=await fetch('/api/sb-watch-sources',{signal:AbortSignal.timeout(8500)});
      if(!response.ok)throw Error('watch_unavailable');
      const snapshot=await response.json();
      if(snapshot.storage!=='supabase')throw Error('watch_unavailable');
      const vault=Date.parse(snapshot.screeningVault?.validUntil)>Date.now()?snapshot.screeningVault:null;
      const stored=vault?.collections||[];
      let lines;
      if(intent==='recent'){
        lines=(vault?.recent||[]).slice(0,8).map(entry=>{
          const work=stored.find(item=>item.screening===entry.work_key);
          if(!work)return '';
          const episode=entry.video_id&&vault.episodes?.[entry.work_key]?.find(item=>item.id===entry.video_id);
          return work.title+(episode?.number?' · '+say('الحلقة ','Episode ')+episode.number:'');
        }).filter(Boolean);
        reply(lines.length?say('أحدث الإضافات المحفوظة:\n','Latest saved additions:\n')+lines.join('\n'):say('ما فيه إضافات جديدة مسجّلة من آخر مزامنة متاحة.','No new additions are recorded in the latest available sync.'));
      }else{
        const rows=[...stored,...(snapshot.collections||[]).filter(item=>!item.sampleEpisode?.short)];
        lines=[...new Set(rows.filter(item=>item.sourceEligible===true).map(item=>item.title))].slice(0,10);
        reply(lines.length?say('هذه عناوين في مكتبة الموقع اجتازت فحص المصدر:\n','These titles in the site library passed source screening:\n')+lines.join('\n'):say('ما ظهرت لي عناوين مؤكدة من المكتبة الآن.','No confirmed library titles are showing right now.'));
      }
      const link=node('a',say('افتح مكتبة المشاهدة','Open the watch library'),'lina-action');
      link.href='/#section=movies';
      link.onclick=()=>get('lina').querySelector('[data-close]')?.click();
      chat.append(link);
    }catch{
      reply(say('تعذرت قراءة المكتبة المحفوظة الآن.','The saved library is unavailable right now.'));
    }
  }
  let typedSiteContext, typedSiteRequest;
  get('lina').addEventListener('close',()=>{
    if(!get('lina').open){typedSiteRequest?.abort();typedSiteContext=undefined;}
  });
  async function send(raw,spoken=false) {
    const question=raw.trim().slice(0,1500);
    if (!question || omniTask?.state==='running') return;
    get('lina-welcome').hidden=true;
    if(get('lina-mode').value!=='translate'){
      const voiceLanguage=spokenLanguageCommand(question);
      if(voiceLanguage){
        setVoiceLanguage(voiceLanguage);
        const message=voiceLanguage==='en-US'?'Voice language switched to English.':'تم تغيير لغة الصوت إلى العربية.';
        if(!spoken)addTurn('user',question);
        reply(message,!spoken);
        return;
      }
    }
    const mode=get('lina-mode').value;
    const past=turns.slice(-8);
    addTurn('user',question);
    if(heartPreview&&mode!=='translate'){
      typedSiteRequest?.abort();
      const controller=new AbortController();
      typedSiteRequest=controller;
      const previousSite=typedSiteContext;
      typedSiteContext=undefined;
      const site=await answerLinaSite(question,controller.signal,fetch,previousSite).catch(error=>{
        if(!controller.signal.aborted)throw error;
      });
      if(controller.signal.aborted)return;
      if(site&&!site.unmatchedSection){
        typedSiteContext=site.context;
        reply(site.text);
        renderLinaSiteControls(site,{dialog:get('lina'),chat,after:chat.querySelector('.sbi-message-assistant:last-child p')});
        chat.scrollTop=chat.scrollHeight;
        return;
      }
    }
    const library=mode!=='translate'&&watchIntent(question);
    if(library){await answerFromWatch(library);return;}
    if(mode!=='translate'&&entertainmentHelp(question))return;
    const normalized=question.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g,'.');
    const calculation=normalized.match(/^(?:احسب\s+)?(-?\d+(?:\.\d+)?)\s*([+×*÷/-])\s*(-?\d+(?:\.\d+)?)$/);
    if(calculation&&mode!=='translate') {
      const a=Number(calculation[1]), b=Number(calculation[3]), o=calculation[2];
      const value=o==='+'?a+b:o==='-'?a-b:o==='*'||o==='×'?a*b:a/b;
      reply(Number.isFinite(value)?String(value):'النتيجة غير معرّفة.');
      return;
    }
    const actions=mode==='translate'?[]:question.split(/\s+(?:ثم|وبعدها|and then)\s+|[؛;]/i).slice(0,4).map(part=>route(part.trim())).filter(Boolean);
    if(actions.length) {
      reply('جهزت خطوات طلبك. اختر الإجراء لمراجعة المدخلات قبل التنفيذ.');
      actions.forEach(appendAction);
      if(mode==='agent'&&actions.some(action=>action.execute)){
        const approved=node('button','نفّذ خطوات الفحص المتاحة','lina-action');
        approved.type='button';
        const plan=actions.filter(action=>action.execute);
        let committed=0, planJob;
        const runPlan=()=>{
          if(planJob?.state==='running'||committed>=plan.length)return;
          if(!confirm(say('تنفيذ خطوات الفحص المتبقية وطلب حالة الخدمات عند الحاجة؟','Run the remaining checks and request service status when needed?')))return;
          approved.disabled=true;
          planJob=start(say('خطوات لينا المعتمدة','Approved Lina actions'),async({signal,progress})=>{
            progress(committed,plan.length);
            while(committed<plan.length){
              signal.throwIfAborted();
              const child=plan[committed].execute();
              if(!child)throw Error(say('لم تبدأ خطوة الفحص','The check did not start'));
              const stop=()=>{if(child.state==='running')child.stop.click();};
              signal.addEventListener('abort',stop,{once:true});
              try{await child.settled;}finally{signal.removeEventListener('abort',stop);}
              if(child.state==='done')committed++;
              signal.throwIfAborted();
              if(child.state!=='done')throw Error(say('لم تكتمل خطوة الفحص','The check did not complete'));
              progress(committed,plan.length);
            }
          },null,runPlan);
          planJob.settled.finally(()=>{
            approved.disabled=committed>=plan.length;
            if(!approved.disabled)approved.textContent=say('استأنف خطوات الفحص','Resume checks');
          });
        };
        approved.textContent=say('نفّذ خطوات الفحص المتاحة','Run available checks');
        approved.onclick=runPlan;
        chat.append(approved);
      }
      if (actions.length===1 && actions[0].run && /^افت(?:ح|حي)\s/u.test(question)) actions[0].run();
      return;
    }
    if(mode==='memory'){get('lina-memory').click();return;}
    if(mode==='creative'&&/^(?:عدّل|عدل|حرّر|حرر|edit|modify|retouch)\s/iu.test(question)){
      const image=attachment.files[0];
      if(image)requestCreativeImage(question,image);
      else reply('أرفق الصورة التي تريد تعديلها أولًا.');
      return;
    }
    if(mode==='creative'&&/^(?:ارسم|ولّد|ولد|أنشئ صورة|اصنع صورة|generate an image|draw|illustrate)/iu.test(question)){requestCreativeImage(question);return;}
    if((mode==='search'||mode==='research')&&!attachment.files[0]){
      get('search-query').value=question.slice(0,120);
      get('omni-research').checked=mode==='research';
      show('search');
      reply('استعلمت عن موضوع البحث. اضغط زر البحث لإرسال العبارة إلى المصادر المعروضة.');
      return;
    }
    if(!get('cloud').checked || !capabilities?.assistant){
      if(get('lina-local-model').checked && !attachment.files[0]){
        await runLocalModel(question,past);
        return;
      }
      const metadata = attachment.files[0] && get('attachment-note').value;
      reply(metadata ? metadata + '\nالتحليل الدلالي يحتاج اتصالًا بمزوّد الذكاء الاصطناعي.' : 'أقدر أحسب، أفتح أقسام الموقع، وأجهز البحث أو التشخيص. جرّب «افتحي فحص الجهاز» أو «ابحثي عن Wi-Fi». المحادثة العامة تحتاج مزوّدًا مهيّأً.');
      return;
    }
    const file=attachment.files[0];
    const mime=file&&selectedMime(file);
    const ocr=mime==='application/pdf'&&get('lina-ocr').checked;
    const video=mime?.startsWith('video/'), audio=mime?.startsWith('audio/');
    const needed=ocr||video||mime?.startsWith('image/')?'vision':audio?'transcription':'document';
    if(file && !capabilities[needed]) { reply('المزوّد الحالي لا يدعم تحليل هذا النوع من الملفات.');return; }
    if(audio&&file.size>1048576){reply('ملف الصوت يجب ألا يتجاوز 1 ميغابايت.');return;}
    const startPage=ocr?Number(get('lina-ocr-start').value):1;
    if(ocr&&(!Number.isInteger(startPage)||startPage<1||startPage>1000)){
      reply(say('أدخل رقم صفحة بداية من 1 إلى 1000.','Enter a start page between 1 and 1000.'));
      return;
    }
    const attachmentConsent=ocr?say('تحويل صفحتين كحد أقصى بدءًا من الصفحة '+startPage+' وإرسال صورهما فقط إلى مزوّد الرؤية؟',
      'Render up to two pages starting at page '+startPage+' and send only those page images to the vision provider?'):video
      ?'إرسال ثلاث لقطات من الفيديو لتحليل الصورة؟ الصوت وملف الفيديو يبقيان على جهازك.'
      :audio?'إرسال ملف الصوت للتفريغ ثم إرسال التفريغ إلى مزوّد المحادثة؟':'إرسال الملف المختار إلى مزوّد التحليل؟';
    if(file && !confirm(attachmentConsent)){queueListening();return;}
    voiceWaiting=voiceOn;
    if(voiceOn)setVoiceState('thinking');
    omniTask=start('طلب لينا OMNI',async ({signal,progress})=>{
      const language=spoken&&mode!=='translate'?get('voice-language').value.slice(0,2):/\p{Script=Arabic}/u.test(question)?'ar':'en';
      const target=spoken&&!file&&cloudVoice&&mode==='translate'&&get('lina-translate-auto').checked
        ?(language==='ar'?'en':'ar'):get('lina-translate').value;
      const payload={question,lang:language,history:past,voice:voiceOn,timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,mode:'omni',consent:true,
        fallbackConsent:!file&&get('lina-free-fallback').checked,omniProfile:{mode,tone:get('lina-tone').value,target}};
      if(ocr){
        const {scannedPdfImage}=await import('./omni-pdf.js');
        const scan=await scannedPdfImage(file,signal,startPage);
        payload.attachment=scan.attachment;
        payload.history=[];
        payload.question=('Read only the visible text in the '+scan.count+' uploaded PDF page image(s) starting at page '+scan.startPage+', from a document of '+scan.total+' pages. Do not infer other pages. Preserve the page numbers and mark unreadable text. User request: '+question).slice(0,1500);
      }else if(file){
        payload.attachment=await encodeAttachment(file,signal,language);
        if(video)payload.question=('The image contains three sampled frames from one video, ordered top to bottom. Describe only visible evidence. No audio was sent. User question: '+question).slice(0,1500);
      }
      progress(1,3);
      const data=await request('/api/sb-ai-beta',signal,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      progress(2,3);
      if(typeof data.answer!=='string'||!data.answer.trim())throw Error('empty response');
      reply(data.answer);
      if(mode==='code'){addExport(data.answer);codeExport(data.answer);}
      for(const item of [...(data.sources||[]),...(data.media||[])].slice(0,8)) {
        const source=external(item);
        if(source)chat.append(source);
      }
    }, (stopped,error)=>{
      if(stopped){voiceWaiting=false;queueListening();return;}
      const message={office_no_text:'لم أجد نصًا قابلاً للقراءة في ملف Office.',office_limit:'يتجاوز محتوى ملف Office حد الاستخراج الآمن.',pdf_no_text:'لم أجد نصًا قابلاً للاستخراج. فعّل OCR من إعدادات المرفق إذا كان الملف مصوّرًا.',pdf_page_range:say('صفحة البداية خارج نطاق الملف.','The start page is outside this document.'),pdf_render:'تعذّر تحويل صفحات PDF. جرّب صورة للصفحة المطلوبة أو ملفًا أصغر.',media_decode:'تعذّر قراءة الفيديو أو ترميزه في هذا المتصفح.',invalid_audio:'صيغة الصوت أو حجمه غير مدعومين.',no_transcription:'لم يُعثر على كلام واضح في الملف.',provider_quota:'وصل المزوّد إلى حد الاستخدام مؤقتًا. جرّب بعد قليل.',blocked:'تعذّر إكمال هذا الطلب.'};
      if(!get('chat-input').value)get('chat-input').value=question;
      reply(message[error?.message]||'تعذّر رد المزوّد. بقي الطلب في حقل الكتابة لإعادة المحاولة.');
    });
  }
  get('chat-form').onsubmit=event=>{
    event.preventDefault();
    if(omniTask?.state==='running')return;
    const input=get('chat-input');
    const text=input.value;
    if(text.trim()){input.value='';void send(text);}
  };

  const orb=document.querySelector('.orb');
  const liveOrb=document.querySelector('.live-orb');
  const waveform=liveOrb.querySelector('path');
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let cloudVoice=false, muted=false, speaking=false, voiceEpoch=0;
  let captureAfter=0, reconnectAttempts=0;
  const stateLabels={
    waiting:'بانتظار إذن الميكروفون…',idle:'جاهزة للكتابة.',
    listening:'أستمع لك…',thinking:'لينا تفكر…',
    transcribing:'جارٍ تفريغ كلامك…',speaking:'لينا تتحدث…',
    muted:'الميكروفون مكتوم.',offline:'بانتظار عودة الإنترنت. سيُستأنف الاستماع تلقائيًا.'
  };
  const englishVoiceStates={
    waiting:'Waiting for microphone permission…',idle:'Ready for text.',
    listening:'Listening…',thinking:'Thinking…',transcribing:'Transcribing…',
    speaking:'Lina is speaking…',muted:'Microphone muted.',
    offline:'Waiting for connection. Listening will resume automatically.'
  };
  function setVoiceState(state){
    liveOrb.dataset.voice=state;
    refreshVoiceControls(state);
    if(state==='speaking'){
      waveform.setAttribute('d','M0 32H35l6-7 6 16 6-23 6 30 6-19 6 8 6-23 6 35 7-28 7 20 6-14 6 5h57');
      delete liveOrb.dataset.signal;
    }else if(state==='muted'||state==='thinking'||state==='transcribing'||state==='offline'||state==='idle'||state==='waiting') {
      waveform.setAttribute('d','M0 32H184');
      delete liveOrb.dataset.signal;
    }
    get('lina-state').textContent=(language==='en'?englishVoiceStates:stateLabels)[state];
  }
  function paintVoice(samples) {
    if(reduceMotion.matches)return;
    if(!samples){waveform.setAttribute('d','M0 32H184');delete liveOrb.dataset.signal;return;}
    liveOrb.setAttribute('data-signal','');
    let line='M0 32';
    for(let index=1;index<60;index++){
      const x=index*184/60;
      const value=(samples[Math.floor(index*samples.length/60)]-128)/128;
      const envelope=Math.sin(Math.PI*index/60);
      const y=32+Math.max(-28,Math.min(28,value*95*envelope));
      line+='L'+x.toFixed(1)+' '+y.toFixed(1);
    }
    waveform.setAttribute('d',line+'L184 32');
  }
  async function voiceTranscribe(file,signal){
    if(!get('cloud').checked)throw Error('cloud_consent_revoked');
    const mime=file.type;
    const audio=await base64(file);
    signal.throwIfAborted();
    if(!get('cloud').checked)throw Error('cloud_consent_revoked');
    const automatic=get('lina-mode').value==='translate'&&get('lina-translate-auto').checked;
    const language=automatic?'auto':get('voice-language').value.startsWith('ar')?'ar':'en';
    const result=await request('/api/sb-ai-transcribe',signal,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({audio,mime,consent:true,language})}).catch(error=>{
      if(error instanceof TypeError||error.name==='TimeoutError')throw Error('transcription_network');
      throw error;
    });
    return typeof result.text==='string'?result.text.trim():'';
  }
  const transport=createVoiceTransport({
    transcribe:voiceTranscribe,onText:text=>void send(text,true),onLevel:samples=>{if(!speaking)paintVoice(samples);},onState:setVoiceState,
    onError:error=>{
      if(!navigator.onLine){setVoiceState('offline');return;}
      if(['rate_limit','transcription_unavailable','transcription_network'].includes(error.message)){
        captureAfter=performance.now()+(error.message==='rate_limit'?8000:1500);
        get('lina-state').textContent='تعذّر التفريغ مؤقتًا. سيعود الاستماع تلقائيًا.';
        return;
      }
      stopVoice('تعذّر التقاط الصوت. يمكنك التحقق من الميكروفون وإعادة تشغيل الجلسة.');
    },
    canRecord:()=>!voiceOn||muted||!navigator.onLine||performance.now()<captureAfter?'':voiceWaiting||speaking?(speaking&&get('lina-barge').checked?'interrupt':''):'listen',
    onInterrupt:interruptVoice
  });
  async function listMicrophones(){
    const target=get('lina-device'),previous=target.value;
    const devices=await navigator.mediaDevices?.enumerateDevices().catch(()=>[])||[];
    target.replaceChildren(new Option('افتراضي',''));
    for(const device of devices.filter(item=>item.kind==='audioinput'&&item.deviceId&&item.deviceId!=='default')){
      target.add(new Option(device.label||'ميكروفون '+target.options.length,device.deviceId));
    }
    if([...target.options].some(option=>option.value===previous))target.value=previous;
  }
  function listVoices(){
    const target=get('lina-output'),previous=target.value;
    target.replaceChildren(new Option('تلقائي',''));
    for(const voice of window.speechSynthesis?.getVoices().filter(v=>v.localService)||[])target.add(new Option(voice.name+' · '+voice.lang,voice.voiceURI));
    if([...target.options].some(option=>option.value===previous))target.value=previous;
  }
  window.speechSynthesis?.addEventListener('voiceschanged',listVoices);
  listVoices();
  let playback=0, playbackWatchdog=0, speechRequest, manualSpeech;
  function finishManualSpeech(){
    if(!manualSpeech)return;
    labelPlayback(manualSpeech,false);
    manualSpeech=undefined;
    if(!voiceOn)setVoiceState('idle');
  }
  function spokenText(text){
    return text.replace(/```[\s\S]*?```/g,' ')
      .replace(/!?\[([^\]\n]+)\]\([^\n)]*\)/g,'$1')
      .replace(/(?:https?:\/\/|www\.)\S+|\/#section=\S+/gi,' ')
      .replace(/^\s{0,3}(?:#{1,6}|>|[-+*])\s+/gm,'')
      .replace(/[`*_~]/g,'').replace(/\s+/g,' ').trim();
  }
  function cancelPlayback() {
    playback++;
    finishManualSpeech();
    speaking=false;
    clearTimeout(playbackWatchdog);
    speechRequest?.abort();
    speechRequest=undefined;
    window.speechSynthesis?.cancel();
  }
  async function speakCloud(text,language,streamHeart=false){
    const controller=new AbortController();
    const signal=controller.signal;
    speechRequest=controller;
    voiceWaiting=true;
    setVoiceState('thinking');
    const chunks=language==='ar'?(text.match(/.{1,175}(?:\s|$)|.{1,175}/gs)||[]):(text.match(/.{1,500}(?:\s|$)|.{1,500}/gs)||[]);
    let reason='';
    try{
      if(streamHeart){
        const detail={text,signal,rate:Number(get('lina-rate').value)||1,onStart:()=>{
          speaking=true;
          setVoiceState('speaking');
        }};
        get('lina').dispatchEvent(new CustomEvent('lina-heart-playback',{detail}));
        if(!detail.playback)throw Error('voice_test_not_ready');
        await detail.playback;
        return;
      }
      for(const chunk of chunks){
        const words=chunk.trim();
        if(!words)continue;
        const resp=await fetch('/api/sb-ai-voice',{
          method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.any([signal,AbortSignal.timeout(20000)]),
          body:JSON.stringify({text:words,dialect:language==='ar'?'ar-SA':'en-US',voice:language==='ar'?'Aoede':'Kore',engine:language==='ar'?'omni-groq':'kokoro',saudiVoice:get('lina-saudi-voice').value,consent:true})
        });
        observeProvider(resp);
        if(!resp.ok||resp.headers.get('content-type')?.split(';')[0]!=='audio/wav')throw Error('cloud_voice');
        const blob=await resp.blob();
        signal.throwIfAborted();
        const url=URL.createObjectURL(blob);
        const audio=new Audio(url);
        audio.playbackRate=Number(get('lina-rate').value)||1;
        const stopPaint=paintWavPlayback(blob,audio,paintVoice);
        try{
          await new Promise((resolve,reject)=>{
            let complete=false;
            const done=error=>{
              if(complete)return;
              complete=true;
              clearTimeout(timer);
              signal.removeEventListener('abort',stop);
              audio.onended=audio.onerror=audio.onplaying=null;
              if(error)reject(error);else resolve();
            };
            const stop=()=>{audio.pause();done(signal.reason);};
            const timer=setTimeout(()=>{audio.pause();done(Error('voice_timeout'));},30000);
            signal.addEventListener('abort',stop,{once:true});
            audio.onplaying=()=>{speaking=true;setVoiceState('speaking');};
            audio.onended=()=>done();
            audio.onerror=()=>done(Error('audio_playback'));
            audio.play().catch(done);
          });
        }finally{
          stopPaint();
          URL.revokeObjectURL(url);
          if(speechRequest===controller)speaking=false;
        }
      }
    }catch{
      if(!signal.aborted)reason='تعذّر تشغيل الرد الصوتي. الرد الكامل ظاهر كتابة.';
    }finally{
      if(speechRequest===controller){
        speechRequest=undefined;
        speaking=voiceWaiting=false;
        finishManualSpeech();
        queueListening(300);
        if(reason)get('lina-state').textContent=reason;
      }
    }
  }
  function reply(text,save=true,manualButton) {
    if(save)addTurn('assistant',text);
    voiceWaiting=false;
    if((!voiceOn&&!manualButton)||!get('lina').open)return;
    cancelPlayback();
    text=spokenText(text);
    if(!text){queueListening();return;}
    if(manualButton){
      manualSpeech=manualButton;
      labelPlayback(manualButton,true);
    }
    const useCloud=(cloudVoice||Boolean(manualButton&&cloudReady))&&get('cloud').checked;
    const voices=window.speechSynthesis?.getVoices().filter(item=>item.localService)||[];
    const language=/\p{Script=Arabic}/u.test(text)?'ar':'en';
    if(heartPreview){
      if(language==='en'&&useCloud)void speakCloud(text,language,true);
      else{
        finishManualSpeech();
        queueListening();
        get('lina-state').textContent=say('صوت HEART متاح للردود الإنجليزية بعد الموافقة على خدمة الصوت.','HEART voice is available for English replies after consent.');
      }
      return;
    }
    if(language==='ar'&&useCloud&&!get('lina-output').value){
      void speakCloud(text,language);
      return;
    }
    const voice=voices.find(item=>item.voiceURI===get('lina-output').value&&item.lang.toLowerCase().startsWith(language))||
      voices.find(item=>item.lang.toLowerCase().startsWith(language)&&/female|zira|samantha|layla|salma|hala/i.test(item.name))||
      voices.find(item=>item.lang.toLowerCase().startsWith(language));
    if(!voice) {
      if(useCloud){void speakCloud(text,language);return;}
      finishManualSpeech();
      get('lina-state').textContent=say('الرد نصي. لا يتوفر صوت محلي لهذه اللغة.','The reply is shown as text. No local voice is available for this language.');
      queueListening(670);
      return;
    }
    voiceWaiting=true;
    const sequence=playback;
    const chunks=text.match(/.{1,150}(?:\s|$)|.{1,150}/gs)||[];
    function next() {
      if((!voiceOn&&!manualSpeech)||sequence!==playback)return;
      const chunk=chunks.shift();
      if(!chunk){speaking=false;voiceWaiting=false;finishManualSpeech();queueListening(260);return;}
      const utterance=new SpeechSynthesisUtterance(chunk.trim());
      utterance.voice=voice;
      utterance.lang=voice.lang;
      utterance.rate=Number(get('lina-rate').value)||1;
      utterance.onend=()=>{if(sequence===playback){clearTimeout(playbackWatchdog);next();}};
      utterance.onerror=()=>{
        if(sequence!==playback)return;
        cancelPlayback();voiceWaiting=false;
        get('lina-state').textContent='تعذّر إكمال تشغيل الصوت. الرد الكامل ظاهر كتابة.';
        queueListening();
      };
      playbackWatchdog=setTimeout(utterance.onerror,24000);
      window.speechSynthesis.speak(utterance);
    }
    orb.dataset.voice='speaking';
    speaking=true;
    setVoiceState('speaking');
    next();
  }
  function queueListening(delay=260) {
    clearTimeout(voiceTimer);
    if(!voiceOn || voiceWaiting || muted)return;
    if(!navigator.onLine){setVoiceState('offline');return;}
    if(cloudVoice){
      captureAfter=Math.max(captureAfter,performance.now()+delay);
      setVoiceState('listening');
    }
    else voiceTimer=setTimeout(listen,delay);
  }
  function listen() {
    if (!voiceOn || voiceWaiting || recognition || muted || cloudVoice || !get('lina').open) return;
    const current=new recognizer();
    recognition=current;
    current.lang=/^en/i.test(navigator.language)?'en-US':'ar-SA';
    if (get('voice-language').value) current.lang=get('voice-language').value;
    current.interimResults=false;
    current.continuous=false;
    let spoken=false;
    current.onstart=()=>{orb.dataset.voice='listening';setVoiceState('listening');};
    current.onresult=event=>{
      const text=event.results[event.resultIndex]?.[0]?.transcript;
      if(!text || !voiceOn || recognition!==current || spoken)return;
      spoken=true;
      reconnectAttempts=0;
      void send(text,true);
    };
    current.onerror=event=>{
      if(!voiceOn || recognition!==current || event.error==='aborted'||event.error==='no-speech')return;
      if(event.error==='network'&&(!navigator.onLine||reconnectAttempts++<2)){
        recognition=null;current.abort();
        queueListening(1800);
        return;
      }
      stopVoice('تعذّر التعرف على الصوت ('+event.error+'). تقدر تكمل كتابة.');
    };
    current.onend=()=>{
      if(recognition!==current)return;
      recognition=null;
      if(!spoken || !voiceWaiting)queueListening(spoken?300:850);
    };
    try{current.start();}catch{stopVoice('تعذّر بدء التعرف الصوتي.');}
  }
  function stopVoice(message=say('الصوت متوقف. الميكروفون مغلق.','Voice stopped. Microphone is off.')) {
    voiceEpoch++;
    captureAfter=reconnectAttempts=0;
    voiceOn=false; voiceWaiting=false; muted=false;cloudVoice=false; clearTimeout(voiceTimer);
    transport.stop();
    clearCapture();
    setVoiceState('idle');
    delete orb.dataset.voice;
    const current=recognition;
    recognition=null;
    current?.abort();
    cancelPlayback();
    get('voice-start').textContent='جلسة صوتية';
    get('voice-stop').disabled=true;
    get('lina-state').textContent=message;
  }
  function interruptVoice(){
    if(omniTask?.state==='running')omniTask.stop.click();
    cancelPlayback();
    voiceWaiting=false;
    queueListening(100);
  }
  async function activateVoice(){
    if(heartPreview){
      get('lina-state').textContent=say('اختر الإنجليزية لتشغيل محادثة HEART.','Select English for the HEART voice session.');
      return;
    }
    if(voiceOn){interruptVoice();return;}
    const attempt=++voiceEpoch;
    get('lina-state').textContent=say('أتحقق من مسار الصوت…','Checking voice availability…');
    await cloudStatus;
    if(attempt!==voiceEpoch||!get('lina').open)return;
    const consent=get('cloud');
    const useCloud=Boolean(!get('lina-private').checked&&capabilities?.transcription&&navigator.mediaDevices?.getUserMedia&&globalThis.MediaRecorder);
    if(!useCloud&&!recognizer){stopVoice(say('هذا المتصفح لا يدعم التعرف الصوتي هنا. يمكنك الكتابة.','Speech recognition is unavailable in this browser. You can still type.'));return;}
    const message=useCloud
      ? say('هل تسمح باستخدام الميكروفون وإرسال المقاطع المنطوقة للتفريغ والنص وسياق المحادثة لمزوّد لينا؟ إذا لم يتوفر صوت محلي، يُرسل نص الرد إلى خدمة النطق.',
        'Allow the microphone and send spoken clips for transcription, then send text and conversation context to Lina’s provider? If local speech is unavailable, the reply text goes to the speech provider.')
      : say('قد يعالج المتصفح صوتك عبر خدمة التعرف التابعة له. هل تسمح بالجلسة؟','Your browser may process audio through its speech recognition service. Start the session?');
    if(!confirm(message)){stopVoice();return;}
    get('lina-welcome').hidden=true;
    if(useCloud)consent.checked=true;
    const current=++voiceEpoch;
    voiceOn=true;cloudVoice=useCloud;
    get('voice-start').textContent='قاطع وتحدث';
    get('voice-stop').disabled=false;
    if(useCloud){
      setVoiceState('waiting');
      try{
        if(await transport.start(get('lina-device').value))await listMicrophones();
      }catch(error){
        if(current===voiceEpoch)stopVoice(error.name==='NotAllowedError'?'إذن الميكروفون غير متاح. تقدر تكمل كتابة.':'تعذّر تشغيل الميكروفون المحدد.');
      }
    }else listen();
  }
  let welcomed=false;
  function showWelcome(){
    const message=get('lina-welcome');
    const english=get('voice-language').value==='en-US';
    message.dir=english?'ltr':'rtl';
    message.textContent=english?'Hi! I’m Lina, your AI assistant at Saudi Byte. How can I help you today? If you’d like to talk with me, press the microphone.':'هلا والله! أنا لينا، مساعدتك الذكية في سعودي بايت. كيف أقدر أساعدك اليوم؟ إذا حبيت تتكلم معي، اضغط على الميكروفون';
  }
  function openAssistantEntry(){
    if(intelligence&&intelligencePath()!=='lina')navigateIntelligence('/ai/lina');
    else openLive();
    if(!get('lina').classList.contains('lina-writing'))get('lina-write').click();
  }
  function openLive(){
    const dialog=get('lina');
    dialog.classList.add('lina-live');
    if(!dialog.open)dialog.show();
    if(dialog.classList.contains('lina-mini'))setLiveSize('');
    if(!welcomed){
      welcomed=true;
      if(!get('remember').checked&&language==='en')setVoiceLanguage('en-US');
      showWelcome();
      get('lina-welcome').hidden=false;
    }
  }
  function spokenLanguageCommand(text){
    const command=text.toLowerCase().normalize('NFKC').replace(/[\u064b-\u065f\u0670]/g,'').replace(/[أإآ]/g,'ا').replace(/[.!؟?،,]+/g,' ').replace(/^(?:يا\s+)?(?:لينا|lina)\s+/,'').replace(/\s+/g,' ').trim();
    const english=/^(?:(?:please|can you|could you)\s+)?(?:switch|change|set|speak|talk)(?:(?: the| your)?(?: voice| spoken)? language)?(?: to| in)? (english|arabic)(?: please)?$/.exec(command);
    if(english)return english[1]==='english'?'en-US':'ar-SA';
    const arabic=/^(?:(?:ابيك|ابي|اريد|ممكن|لو سمحتي)\s+)?(?:تغيير|تغيرين|تغيري|غيري?|بدلي?|حولي?|تكلمي?|تتكلمين|تحدثي?|خليك)(?: لغة الصوت| اللغة الصوتية| اللغة| الصوت)?\s*(?:(?:الى|على|لل|ل|ب|بال|بـ)\s*)?(?:ال)?(انجليزي(?:ة)?|انقليزي(?:ة)?|انكليزي(?:ة)?|عربي(?:ة)?|english|arabic)$/.exec(command);
    if(arabic)return /عربي|arabic/.test(arabic[1])?'ar-SA':'en-US';
    return null;
  }
  function paintVoiceLanguage(){
    const english=get('voice-language').value==='en-US';
    const button=get('lina-voice-language');
    button.dataset.voiceLanguage=english?'en':'ar';
    get('lina-voice-current').textContent=english?'English':'العربية';
    button.setAttribute('aria-pressed',String(english));
    const label=english?say('لغة الصوت: الإنجليزية. بدّل إلى العربية','Voice language: English. Switch to Arabic'):
      say('لغة الصوت: العربية. بدّل إلى الإنجليزية','Voice language: Arabic. Switch to English');
    button.setAttribute('aria-label',label);
    button.title=label;
  }
  function setVoiceLanguage(value){
    const selector=get('voice-language');
    if(selector.value===value){paintVoiceLanguage();return;}
    selector.value=value;
    selector.dispatchEvent(new Event('change',{bubbles:true}));
  }
  get('lina-voice-language').onclick=()=>setVoiceLanguage(get('voice-language').value==='ar-SA'?'en-US':'ar-SA');
  get('voice-language').addEventListener('change',()=>{
    paintVoiceLanguage();
    const english=get('voice-language').value==='en-US', status=get('lina-language-status');
    status.textContent=english?'Voice language: English':'لغة الصوت: العربية';
    status.dir=english?'ltr':'rtl';
    status.hidden=false;
    if(!get('lina-welcome').hidden)showWelcome();
    if(!voiceOn)return;
    if(omniTask?.state==='running')omniTask.stop.click();
    cancelPlayback();
    voiceWaiting=false;
    if(cloudVoice)transport.discardRecording();
    else if(recognition){const old=recognition;recognition=null;old.abort();}
    if(!muted)queueListening(200);
  });
  paintVoiceLanguage();
  function refreshVoiceControls(state=liveOrb.dataset.voice){
    const interrupt=voiceOn&&!muted&&['thinking','transcribing','speaking'].includes(state);
    const text=!voiceOn?'تشغيل الميكروفون':muted?'إلغاء الكتم':interrupt?'قاطع الرد':'كتم الميكروفون';
    get('lina-mic').setAttribute('aria-pressed',String(muted));
    get('lina-mic').querySelector('use').setAttribute('href',muted?'#i-mute':'#i-mic');
    labelControl('lina-mic',text);
  }
  function setLiveSize(size){
    const dialog=get('lina');
    dialog.classList.toggle('lina-mini',size==='mini');
    dialog.classList.toggle('lina-full',size==='full');
    for(const [id,pressed,off,on] of [
      ['lina-float',size==='mini','تصغير','تكبير'],['lina-expand',size==='full','ملء النافذة','استعادة الحجم']
    ]){
      get(id).setAttribute('aria-pressed',String(pressed));
      labelControl(id,pressed?on:off);
    }
  }
  function labelControl(id,text){
    const button=get(id);
    button.title=translated(text,language);
    button.querySelector('span').textContent=button.title;
  }
  function toggleLivePanel(key,klass,off,on){
    const button=get(key);
    const pressed=get('lina').classList.toggle(klass);
    button.setAttribute('aria-pressed',String(pressed));
    labelControl(key,pressed?on:off);
    return pressed;
  }
  get('voice-start').onclick=()=>{void activateVoice();};
  get('lina-mic').onclick=()=>{
    if(!voiceOn){void activateVoice();return;}
    if(!muted&&['thinking','transcribing','speaking'].includes(liveOrb.dataset.voice)){interruptVoice();return;}
    toggleMute();
  };
  get('lina-write').onclick=()=>{
    if(toggleLivePanel('lina-write','lina-writing','عرض المحادثة','إخفاء المحادثة'))get('chat-input').focus();
  };
  get('lina-settings').onclick=()=>{
    get('lina').querySelector('.lina-preferences').open=toggleLivePanel('lina-settings','lina-settings-open','المزيد من خيارات لينا','إخفاء خيارات لينا');
  };
  get('lina-live-file').onclick=()=>attachment.click();
  get('cloud').addEventListener('change',()=>{
    if(get('cloud').checked)return;
    if(omniTask?.state==='running')omniTask.stop.click();
    if(manualSpeech)cancelPlayback();
    if(voiceOn)stopVoice('أُوقف الصوت والإرسال إلى المزوّد بعد إلغاء الموافقة.');
  });
  function toggleMute(){
    if(!voiceOn)return;
    muted=!muted;
    refreshVoiceControls();
    if(cloudVoice)transport.setMuted(muted);
    else if(muted){
      const current=recognition;recognition=null;current?.abort();
    }
    if(muted)setVoiceState('muted');
    else queueListening();
  }
  get('lina-device').onchange=async()=>{
    if(!voiceOn||!cloudVoice)return;
    try{await transport.start(get('lina-device').value);transport.setMuted(muted);}
    catch{stopVoice('تعذّر تشغيل الميكروفون المحدد.');}
  };
  get('lina-float').onclick=()=>setLiveSize(get('lina').classList.contains('lina-mini')?'':'mini');
  get('lina-expand').onclick=()=>setLiveSize(get('lina').classList.contains('lina-full')?'':'full');
  get('voice-stop').onclick=()=>stopVoice();
  get('lina-end').onclick=()=>stopVoice();
  get('lina').addEventListener('close',()=>{
    if(get('lina').open)return;
    stopVoice();
    get('lina-welcome').hidden=true;
    get('lina').classList.remove('lina-live','lina-mini','lina-full','lina-writing','lina-settings-open');
    for(const [id,label] of [['lina-float','تصغير'],['lina-expand','ملء النافذة'],['lina-write','عرض المحادثة'],['lina-settings','المزيد من خيارات لينا']]){
      get(id).setAttribute('aria-pressed','false');
      labelControl(id,label);
    }
    clearCapture();
  });
  window.addEventListener('pagehide',()=>{stopVoice();clearCapture();});
  window.addEventListener('offline',()=>{
    if(!voiceOn||muted)return;
    if(cloudVoice)transport.discardRecording();
    if(!speaking)setVoiceState('offline');
  });
  window.addEventListener('online',()=>{if(voiceOn)queueListening();});
  myByte=mountMyByte({get,node,say,contents});
  cleanUI=cleanTools({
    myByte,hideCode:heartPreview,
    get,node,say,contents,searchItems:()=>[...localSearchItems.values()],
    openPage:path=>{if(!navigateStandalone(new URL(path,location.origin)))location.assign(path);},
    taskCount:()=>tasks.filter(task=>task.state==='running').length,
    serviceState:()=>serviceSummary,
    cloudState:()=>({ready:cloudReady,error:providerError}),
    openLina:text=>{
      openAssistantEntry();
      get('chat-input').value=text;
      get('chat-input').focus();
    }
  });
  get('nexus-language').addEventListener('click',()=>{
    refreshVoiceControls();paintVoiceLanguage();renderCloudNote();
    if(!get('lina-welcome').hidden)showWelcome();
    const state=liveOrb.dataset.voice, status=get('lina-state');
    if(state&&[stateLabels[state],englishVoiceStates[state]].includes(status.textContent))status.textContent=(language==='en'?englishVoiceStates:stateLabels)[state];
  });
  if(heartPreview){
    for(const link of document.querySelectorAll('[data-sbi-nav]'))link.hidden=false;
    const brand=document.querySelector('.top .brand');
    brand.classList.add('sbi-brand');
    const logo=brand.querySelector('img');
    logo.src='/nexus/intelligence-sb.webp';
    logo.width=139;logo.height=64;
    brand.append(node('span','SAUDI BYTE'));
    document.body.dataset.sbiEnabled='true';
    document.querySelector('[data-sbi-legacy-entry]').hidden=true;
    document.querySelector('.sbi-home-entry').hidden=false;
    const floating=get('sbi-floating-entry');
    floating.hidden=false;
    const headerAssistant=get('header-assistant');
    const dialog=get('lina');
    const heading=dialog.querySelector('.sbi-chat-head');
    const headerActions=node('div','','sbi-chat-header-actions');
    heading.append(headerActions);
    headerActions.append(heading.querySelector('.sbi-chat-back'),get('lina-orb-options'));
    const session=dialog.querySelector('.sbi-chat-session');
    session.append(get('voice-stop'),get('lina-end'));
    const attach=get('sbi-lina-attach');
    attach.hidden=false;
    attach.onclick=()=>get('lina-live-file').click();
    const refreshEntry=()=>{
      const active=dialog.dataset.realtimeSession==='active';
      floating.href=active||intelligencePath()==='lina'?'/ai/lina':'/ai';
      floating.dataset.voice=active?'active':'idle';
      headerAssistant.setAttribute('aria-label',say('افتح محادثة الصوت في SB INTELLIGENCE','Open SB INTELLIGENCE voice chat'));
    };
    new MutationObserver(refreshEntry).observe(dialog,{attributes:true,attributeFilter:['data-realtime-session','class']});
    window.addEventListener('popstate',refreshEntry);
    get('nexus-language').addEventListener('click',refreshEntry);
    floating.addEventListener('click',event=>{
      if(intelligencePath()!=='lina'||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      openAssistantEntry();
    });
    refreshEntry();
    const oldCodeOption=get('lina-mode').querySelector('[value=code]');
    if(oldCodeOption)oldCodeOption.hidden=true;
    let voiceChoiceSet=false;
    const openIntelligenceLina=()=>{
      openLive();
      if(!get('lina').classList.contains('lina-writing'))get('lina-write').click();
      if(!voiceChoiceSet){
        voiceChoiceSet=true;
        if(get('voice-language').value!=='en-US')setVoiceLanguage('en-US');
      }
    };
    intelligence=mountIntelligence({
      get,say,show,navigate:navigateIntelligence,openLina:openIntelligenceLina,
      canChat:()=>Boolean(cloudReady),
      runHealth:async()=>{
        const task=scan(false);
        await task.settled;
        return task.state==='done'?get('health-result').textContent:null;
      },
      setLinaThread:messages=>{
        if(get('lina').dataset.realtimeSession==='active')get('lina-end').click();
        typedSiteRequest?.abort();typedSiteContext=undefined;
        turns=messages.slice(-40);
        chat.replaceChildren();
        for(const turn of turns)renderTurn(turn.role,turn.text);
        remember();
      },
      toolbox:tool=>{
        const url=new URL('/nexus/toolbox.html#'+tool,location.origin);
        if(!navigateStandalone(url))navigateIntelligence('/#page=toolbox&tool='+tool);
      }
    });
    document.addEventListener('sbi-voice-level',event=>intelligence?.reportWave(event.detail));
    syncSection();
  }
  mountHomeSports({get,node,say});
  openLinkedPanel();
})();

;(()=>{if(!location.hostname.startsWith('saudi-99-preview'))return;const key='sb-preview-presence-v1';let id;try{id=localStorage.getItem(key);if(!/^[0-9a-f-]{36}$/i.test(id||'')){id=crypto.randomUUID();localStorage.setItem(key,id)}}catch{return}const tick=()=>{if(document.visibilityState!=='visible')return;fetch('https://fsctbkyzgckbuxejiaxe.supabase.co/rest/v1/rpc/sb_preview_heartbeat',{method:'POST',headers:{apikey:'sb_publishable_XpTnggE5lZfaG334Il-eIg_utGn32dI','Content-Type':'application/json'},body:JSON.stringify({p_session:id}),cache:'no-store'}).catch(()=>{})};tick();setInterval(tick,30000);document.addEventListener('visibilitychange',tick)})();
