'use strict';
(()=>{const home=document.getElementById('home'),tabs=document.getElementById('tabs'),hero=home?.querySelector('.hero');if(!home||!tabs||!hero)return;
const E=(name,cls,txt)=>{const el=document.createElement(name);if(cls)el.className=cls;if(txt)el.textContent=txt;return el};
const trans=(el,ar,en)=>{el.dataset.ar=ar;el.dataset.en=en;el.textContent=document.documentElement.lang==='en'?en:ar;return el};
const groups=[
 ['01','اللعب والمحتوى','PLAY & DISCOVER',[
 ['games','الألعاب والمودات','Games & Mods','games','مكتبة الألعاب، المودات والإصدارات','Library, mods and upcoming games'],
 ['deals','العروض والمجانيات','Deals & Freebies','deals','تخفيضات Steam والألعاب المجانية','Steam deals and free games'],
 ['guides','الشروحات والأخبار','Guides & News','guides','أدلة وحلول وتحديثات','Guides, fixes and updates']]],
 ['02','الكمبيوتر والبرامج','PC & SOFTWARE',[
 ['apps','البرامج والأدوات','Software & Tools','apps','تصفّح البرامج حسب احتياجك','Explore software by category'],
 ['sb-builder','تجميعات الكمبيوتر','PC Builds','builder','رتّب القطع على ميزانيتك','Build around your budget'],
 ['health','فحص الجهاز','Device Check','health','قياسات المتصفح وتوافق الألعاب','Browser readings & game compatibility'],
 ['lab','مختبر الأداء والمقارنات','Performance Lab','lab','قارن القطع وتعرّف على أداء جهازك','Compare hardware and performance'],
 ['themes','ثيمات الكمبيوتر','PC Themes','more','خصّص شكل جهازك','Personalize your PC']]],
 ['03','الأنمي والسينما والتلفزيون','ANIME, CINEMA & TV',[
 ['anime','الأنمي','Anime','anime','المكتبة ومواعيد الحلقات','Library and episode schedules'],
 ['movies','السينما والمسلسلات','Cinema & Series','movies','بوسترات ومختارات ومعلومات العرض','Posters, charts and release details'],
 ['tv','التلفزيون المباشر','Live TV','tv','القنوات من داخل القسم','Channels inside the section']]]
];
function nav(id){if(id==='sb-builder'){tabs.querySelector('[data-sb-lab-shortcut="sb-builder"]')?.click();return;}
 const first=id==='anime'?tabs.querySelector('[data-signature-target="anime"]'):null;
 (first||tabs.querySelector('button[data-p="'+id+'"]:not([data-sb-lab-shortcut])'))?.click();}
const block=E('div','sb-portal-hub'), rail=E('nav','sb-portal-index');rail.setAttribute('aria-label','Saudi Byte sections');
for(const [n,label,en,items] of groups){
 const group=E('section','sb-portal-group');group.id='sb-portal-group-'+n;
 const top=E('div','sb-portal-group-title'), leading=E('div');leading.append(E('span','sb-portal-number',n),trans(E('h2'),label,en));top.append(leading,E('span','sb-portal-aux',en));group.append(top);
 const grid=E('div','sb-portal-grid');for(const [id,ar,eng,art,description,descEn] of items){
  const b=E('button','sb-portal-card');b.type='button';b.dataset.portalNav=id;b.dataset.portalArt=art;
  const photo=E('span','sb-portal-art sb-mobile-art sb-art-'+art);photo.setAttribute('aria-hidden','true');
  const origin=(id==='sb-builder'?tabs.querySelector('[data-sb-lab-shortcut="sb-builder"]'):tabs.querySelector('button[data-p="'+id+'"]:not([data-sb-lab-shortcut])'))?.querySelector('svg');
  const icon=E('span','sb-portal-icon');icon.setAttribute('aria-hidden','true');if(origin)icon.append(origin.cloneNode(true));
  const copy=E('span','sb-portal-card-copy');copy.append(icon,trans(E('strong'),ar,eng),trans(E('span'),description,descEn));b.append(photo,copy,E('span','sb-portal-arrow','↗'));b.addEventListener('click',()=>nav(id));grid.append(b);
 }
 group.append(grid);block.append(group);
 const j=trans(E('a','sb-portal-jump'),label,en);j.href='#'+group.id;rail.append(j);
}
const actions=E('div','sb-portal-hero-actions');const find=trans(E('a','sb-portal-primary'),'الأقسام','Browse sections');find.href='#sb-portal-group-01';
const lina=trans(E('a','sb-portal-secondary'),'المساعد الذكي','AI assistant');lina.href='/ai-assistant.html';actions.append(find,lina);
hero.querySelector('.hero-copy')?.append(actions);
const premiere=home.querySelector('.sb-premiere-bar');if(premiere)premiere.after(rail,block);else hero.after(rail,block);
home.classList.add('sb-portal-ready');
})();
