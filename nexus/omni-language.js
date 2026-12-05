const labels=new Map(Object.entries({
 'المزيد من خيارات لينا':'More Lina options','إخفاء خيارات لينا':'Hide Lina options',
 'اختصارات سعودي بايت':'Saudi Byte shortcuts','حالة سعودي بايت':'Saudi Byte status',
 'سعودي بايت | الألعاب والكمبيوتر والتقنية':'Saudi Byte | Gaming, PCs and technology',
 'الإشعارات والمهام':'Notifications and tasks','القائمة الرئيسية':'Main menu','سعودي بايت Nexus Edition':'Saudi Byte Nexus Edition',
 'واجهة سعودي بايت':'Saudi Byte home','حالة فحص المتصفح':'Browser check status','أدوات NEXUS':'NEXUS tools',
 'مركز صحة الجهاز':'Device health center','قسم سعودي بايت':'Saudi Byte section','جلسة لينا الصوتية':'Lina voice session',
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
 'بانتظار الفحص':'Awaiting check',
 'جارٍ طلب الكتالوج…':'Loading catalogue…',
 'حلّل سجلات الأعطال على جهازك':'Analyze crash logs on your device',
 'حالة الخدمات من مصادرها':'Service status from official sources',
 'معلومات المتصفح وزمن الاتصال':'Browser details and connection latency',
 'لا توجد مهام في هذه الجلسة.':'No tasks in this session.',
 'يعرض الفحص ما يتيحه المتصفح فعليًا. عدد الخيوط المتاحة والسعة التقريبية لا يمثلان نسبة استهلاك الجهاز. قياس التخزين يخص هذا الموقع.':'This check uses browser data. Available threads and estimated memory do not measure device usage. Storage is for this site.',
 'اختر سجلًا نصيًا حتى 8 ميغابايت. يُقرأ محليًا، ويعرض الأسطر المطابقة فقط.':'Choose a text log up to 8 MB. The browser reads it locally and displays matching lines.',
 'ملف السجل':'Log file',
 'رشّح بفاصلة عمودية':'Separate filters with a vertical bar',
 'حلّل الملف':'Analyze file',
 'نزّل التقرير':'Download report',
 'أرفق التقرير في لينا':'Attach report in Lina',
 'البيانات من صفحات الحالة الرسمية. تظهر الخدمة المتعذّرة على حدة.':'Status comes from official pages. Sources that cannot be reached appear separately.',
 'حدّث الحالة':'Refresh status',
 'تابع الحالة كل 60 ثانية ما دامت الصفحة مفتوحة':'Check status every 60 seconds while the page is open',
 'البحث الموسّع في ويكيبيديا وCrossref وOpen Library':'Extended search in Wikipedia, Crossref and Open Library',
 'تُرسل عبارة البحث إلى المصادر المختارة عند الضغط على «ابحث».':'Search sends your query to the selected sources.',
 'ملاحظة':'Note',
 'مهمة':'Task',
 'روتين':'Routine',
 'الحفظ محلي في هذا المتصفح.':'Saved locally in this browser.',
 'صدّر تقريرًا نصيًا':'Export a text report',
 'صدّر المواعيد للتقويم':'Export calendar dates',
 'GUARDIAN · قراءة عنوان الرابط':'GUARDIAN · URL inspection',
 'الرابط':'URL',
 'افحص صيغة الرابط':'Check URL format',
 'RESCUE · فرز رسالة عطل':'RESCUE · Error triage',
 'رسالة العطل أو نتيجة الفحص':'Error message or check result',
 'راجع الأدلة':'Review evidence',
 'GAME COACH · قراءة قياس الإطارات':'GAME COACH · Frame-rate analysis',
 'FPS المقاس':'Measured FPS',
 'معدل الشاشة Hz':'Display refresh rate (Hz)',
 'احسب الفجوة':'Calculate the gap',
 'رابط لعبة Steam أو رقمها':'Steam game link or ID',
 'اعرض متطلبات التشغيل المنشورة':'Show published requirements',
 'TEACHER · تمارين حسابية':'TEACHER · Arithmetic exercises',
 'المستوى':'Level',
 'أساسي':'Basic',
 'قياسي':'Standard',
 'تمرين جديد':'New exercise',
 'إجابتك':'Your answer',
 'تحقّق من الإجابة':'Check answer',
 'DIGITAL TWIN · مقارنة ترقية':'DIGITAL TWIN · Compare two configurations',
 'نتيجة الاختبار الحالي':'Current benchmark',
 'نتيجة اختبار القطعة المقترحة بنفس المقياس':'Proposed part benchmark on the same scale',
 'مقبس المعالج المقترح':'Proposed CPU socket',
 'مقبس اللوحة الحالية':'Current motherboard socket',
 'الميزانية بالريال':'Budget in SAR',
 'سعر القطعة بالريال':'Part price in SAR',
 'قارن المدخلات':'Compare inputs',
 'SMART SHOPPER · Steam السعودية':'SMART SHOPPER · Steam Saudi Arabia',
 'اسم اللعبة':'Game name',
 'ترسل العبارة لمتجر Steam. يظهر السعر بالريال عندما يورده المتجر.':'Steam receives the search query. Prices appear in SAR when the store provides one.',
 'استعلم عن السعر':'Check price',
 'مساحة عمل سعودي بايت':'Saudi Byte workspace',
 'محرر الأكواد والملفات':'Code and file editor',
 'اكتب JSON أو الصق نصًا برمجيًا. تعرض الأداة فحص البنية لـ JSON وإحصاءات النص، دون تشغيل الكود.':'Enter JSON or paste source code. The tool checks JSON syntax and shows text statistics without executing code.',
 'نص أو كود':'Text or code',
 'المحتوى':'Content',
 'افحص المحتوى':'Check content',
 'نزّل الناتج':'Download result',
 'جاهزة للكتابة. الميكروفون مغلق.':'Ready for text. Microphone is off.',
 'العربية':'Arabic',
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
  for(const item of root.querySelectorAll('[aria-label],[title],[placeholder],[alt]')){
    for(const key of ['aria-label','title','placeholder','alt']){
      const original=item.getAttribute(key);
      if(labels.has(original))attrs.push({item,key,original,english:labels.get(original)});
    }
  }
  return language=>{
    for(const record of textTargets)if(record.item.isConnected)record.item.nodeValue=language==='en'?record.english:record.original;
    for(const record of attrs)record.item.setAttribute(record.key,language==='en'?record.english:record.original);
  };
}
