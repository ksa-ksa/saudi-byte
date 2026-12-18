export const publicSections = [
  ['games','الألعاب','Games'],
  ['mods','المودات','Mods'],
  ['apps','البرامج والتنزيلات','Software and downloads'],
  ['lab','تجميعات الكمبيوتر','PC builds'],
  ['deals','العروض','Deals'],
  ['free','المجانيات','Free games'],
  ['upcoming','الألعاب القادمة','Upcoming games'],
  ['guides','الشروحات والأخبار','Guides and news'],
  ['health','صحة الجهاز','Device health'],
  ['discord','مجتمع ديسكورد','Discord'],
  ['support','الدعم','Support'],
  ['about','عن سعودي بايت','About Saudi Byte'],
  ['performance','مختبر الأداء','Performance lab'],
  ['tv','التلفزيون المباشر','Live TV'],
  ['themes','الثيمات','Themes'],
  ['trending','الرائج','Trending']
];

export const homeSection = ['home','خدمات سعودي بايت','Saudi Byte services'];

export function byteRoute(params){
  const section=params.get('section'),legacy=params.get('page'),tool=params.get('tool');
  if(section==='health'||tool==='sb-pc'||tool==='sb-compat'||legacy==='health')return 'health';
  if(section==='performance'||legacy==='speed'||legacy==='performance')return 'performance';
  if(params.has('page')||params.has('tool')||params.has('classic'))return '';
  const key=params.get('section')||'home';
  return ['home','games','apps','lab','deals','discord','performance','support','about','guides','health'].includes(key)?key:'';
}
