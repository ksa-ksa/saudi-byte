const labels=new Map(Object.entries({
 'الإغلاق':'Close','إغلاق':'Close','البحث':'Search','جميع الأقسام':'All sections','أقسام سعودي بايت':'Saudi Byte sections',
 'تحدث مع لينا من أي قسم':'Talk to Lina from any section','افتح لينا OMNI':'Open Lina OMNI',
 'الملفات والذاكرة وإعدادات لينا':'Files, memory and Lina settings','عرض وتعديل المحادثة المحفوظة':'View and edit the saved conversation',
 'أرشيف المحادثات المحلي':'Local conversation archive','عنوان المحادثة':'Conversation title','ابحث في الأرشيف':'Search the archive',
 'تُحفظ الرسائل النصية فقط على هذا المتصفح.':'Only text messages are saved in this browser.',
 'احفظ في الأرشيف':'Save to archive','محادثة جديدة':'New conversation','امسح الأرشيف':'Clear archive','احفظ التعديل':'Save changes',
 'سجل المحادثة بصيغة JSON':'Conversation in JSON','امسح المحادثة والذاكرة':'Clear current conversation and preferences',
 'احفظ آخر المحادثات في هذا المتصفح':'Save the current conversation in this browser',
 'محادثة خاصة لهذه الجلسة':'Private conversation for this session','استخدم نموذج المتصفح المحلي إن كان مثبتًا':'Use the local browser model if installed',
 'أوافق على إرسال الطلب وسياقه والمرفق المختار إلى مزوّد الذكاء الاصطناعي':'Allow sending the request, its context and the selected attachment to the AI provider',
 'جارٍ التحقق من اتصال المزوّد…':'Checking provider availability…','اختر ملفًا':'Choose a file','أزل المرفق':'Remove attachment',
 'OCR للـPDF المصوّر — أول صفحتين':'Scanned PDF OCR — first two pages',
 'لغة الصوت':'Voice language','الوضع':'Mode','لغة الترجمة':'Translation language','الأسلوب':'Tone',
 'الترجمة إلى اللغة المختارة':'Translate to the selected language',
 'ترجمة الصوت بالتناوب بين العربية والإنجليزية في وضع الترجمة السحابي':'Alternate Arabic and English in cloud voice translation mode',
 'الميكروفون':'Microphone','سرعة الصوت':'Speaking speed','صوت لينا المحلي':'Local Lina voice','الصوت السعودي':'Saudi voice',
 'افتراضي':'Default','تلقائي':'Automatic','عائشة':'Aisha','لولوة':'Lulwa','نورة':'Noura',
 'ودّي':'Friendly','مختصر':'Concise','مفصّل':'Detailed','هادئة':'Slower','عادية':'Normal','سريعة':'Faster',
 'المقاطعة الصوتية مع سماعات الرأس (عند توفر تفريغ الصوت)':'Allow voice interruption with headphones when transcription is available',
 'رسالتك':'Your message','أرسل':'Send','جلسة صوتية':'Voice session','إيقاف الصوت':'Stop voice',
 'مثال: افتحي فحص الجهاز ثم ابحثي بالويب عن Wi-Fi':'Example: Open Device health, then search the web for Wi-Fi',
 'السجل المحلي':'Local history','احفظ أسماء المهام وحالتها وتوقيتها':'Save task titles, status and timestamps','امسح السجل':'Clear history',
 'ابدأ الفحص':'Start check','أدوات صحة الجهاز الحالية':'Device health tools','أرسل ملخص الفحص إلى لينا محليًا':'Attach the diagnostic summary in Lina',
 'البحث بالمصادر':'Search with sources','عبارة البحث':'Search query','ابحث':'Search','نزّل تقرير المصادر':'Download source report',
 'جهّز مقارنة المقتطفات مع لينا':'Prepare an excerpt comparison with Lina',
 'تشغيل الميكروفون':'Start microphone','قاطع الرد':'Interrupt reply','قاطع وتحدث':'Interrupt and speak','كتم الميكروفون':'Mute microphone',
 'إلغاء الكتم':'Unmute microphone','التقط من الكاميرا':'Capture camera','التقط من الشاشة':'Capture screen','إرفاق ملف':'Attach a file',
 'عرض المحادثة':'Show transcript','إخفاء المحادثة':'Hide transcript','إعدادات الصوت':'Voice settings','إخفاء الإعدادات':'Hide settings',
 'تصغير':'Minimize','تكبير':'Expand','ملء النافذة':'Fill window','استعادة الحجم':'Restore size','إنهاء الصوت':'End voice',
 'أدوات لينا OMNI':'Lina OMNI tools','مساحة العمل والروتين':'Workspace and routines','نزّل حزمة ZIP':'Download ZIP',
 'استعادة نسخة مساحة العمل':'Restore workspace backup','معاينة وطباعة PDF':'Preview and print PDF','مشروع':'Project',
 'النوع':'Type','العنوان':'Title','التفاصيل':'Details','التاريخ اختياري':'Date (optional)','احفظ العنصر':'Save item',
 'عنصر جديد':'New item','تراجع عن آخر تعديل':'Undo last change','صدّر JSON':'Export JSON','صدّر Word':'Export Word','صدّر Excel':'Export Excel',
 'تحقّق من حظر النطاق':'Check domain block status'
}));

export function translated(text,language){
  return language==='en'?(labels.get(text)||text):text;
}
export function staticTranslations(root){
  const textTargets=[];
  const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  for(let item=walk.nextNode();item;item=walk.nextNode()){
    if(item.parentElement?.closest('script,style,[data-copy-en]'))continue;
    const original=item.nodeValue;
    const english=labels.get(original.trim());
    if(english)textTargets.push({item,original,english:original.replace(original.trim(),english)});
  }
  const attrs=[];
  for(const item of root.querySelectorAll('[aria-label],[title],[placeholder]')){
    for(const key of ['aria-label','title','placeholder']){
      const original=item.getAttribute(key);
      if(labels.has(original))attrs.push({item,key,original,english:labels.get(original)});
    }
  }
  return language=>{
    for(const record of textTargets)if(record.item.isConnected)record.item.nodeValue=language==='en'?record.english:record.original;
    for(const record of attrs)record.item.setAttribute(record.key,language==='en'?record.english:record.original);
  };
}
