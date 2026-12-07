const topics=[
 ['web',/ويب|مواقع|javascript|html|css|programming|برمجة/iu,'البرمجة والويب','Programming and web',
  ['يحدد HTML الهيكل، وCSS التنسيق، وJavaScript السلوك.','HTML defines structure, CSS styles it, and JavaScript adds behavior.'],
  ['مثال HTML: <button type="button">حفظ</button>، وهو عنصر يمكن الوصول إليه بلوحة المفاتيح دون محاكاة زر.','HTML example: <button type="button">Save</button> provides native keyboard access.'],
  ['أنشئ عنوانًا وفقرة وزرًا باستخدام العناصر الدلالية.','Build a heading, paragraph and button using semantic elements.'],
  ['أي طبقة تعالج النقر؟','Which layer handles a click?'],['HTML','JavaScript','CSS'],1],
 ['pc',/صيان|مكونات|عتاد|hardware|maintenance|computer parts/iu,'مكونات الكمبيوتر وصيانته','PC hardware and maintenance',
  ['تحتفظ RAM ببيانات العمل المؤقتة. القرص يحتفظ بالملفات بعد إيقاف الجهاز.','RAM holds active data temporarily. Storage retains files when power is off.'],
  ['إذا امتلأت الذاكرة عند فتح برامج كثيرة، أغلق واحدًا وراقب الاستعمال قبل شراء قطع.','If memory fills with many apps open, close one and measure again before buying hardware.'],
  ['سجّل الذاكرة المتاحة قبل فتح التطبيقات وبعده وقارن القياسين.','Record available memory before and after opening apps and compare.'],
  ['أين يبقى الملف بعد انقطاع الكهرباء؟','Where does a saved file persist after power loss?'],['RAM','CPU cache','SSD'],2],
 ['windows',/ويندوز|windows|أعطال|troubleshoot/iu,'ويندوز وحل الأعطال','Windows troubleshooting',
  ['ابدأ برمز العطل ومتى ظهر وآخر تغيير. غيّر عاملًا واحدًا ثم أعد الاختبار.','Start with the error code, when it appeared, and the last change. Change one variable and retest.'],
  ['إذا بدأ العطل بعد تحديث تعريف، تحقّق من سجل التحديثات أولًا.','If a crash started after a driver update, check update history first.'],
  ['اكتب سجلًا قصيرًا يميّز الملاحظة الفعلية عن فرضية السبب.','Write a short log separating an observation from a hypothesis.'],
  ['ما البداية الأنسب؟','What is the best first step?'],['توثيق رمز العطل / Record the error','تعديل السجل فورًا / Edit the registry','حذف التعريفات / Remove drivers'],0],
 ['security',/الأمن|أمن|cyber|security|phish/iu,'الأمن السيبراني الدفاعي','Defensive cybersecurity',
  ['تحقق من عنوان الموقع قبل إدخال كلمة المرور واستخدم مصادقة متعددة العوامل.','Verify the site address before entering credentials and use multi-factor authentication.'],
  ['رسالة عاجلة تطلب كلمة المرور مثال تصيّد. افتح الخدمة من عنوانها المعروف.','An urgent message asking for a password is a phishing signal. Open the service from its known address.'],
  ['اكتب قائمة تحقق دفاعية لحسابك تشمل تحديثات النظام والنسخ الاحتياطي والمصادقة.','Write a defensive account checklist with updates, backups and authentication.'],
  ['كيف تتحقق من رسالة مشبوهة؟','How should you verify a suspicious message?'],['إرسال كلمة المرور / Send credentials','فتح الخدمة من عنوان معروف / Use its known address','تنزيل المرفق / Download the attachment'],1],
 ['networks',/شبكات|إنترنت|انترنت|network|internet|dns/iu,'الشبكات والإنترنت','Networks and the Internet',
  ['DNS يحوّل أسماء المضيفين إلى عناوين. اتصال HTTPS يتحقق من هوية الخدمة ويشفّر النقل.','DNS resolves hostnames. HTTPS verifies the service identity and encrypts transport.'],
  ['في example.org، يبدأ المتصفح بالبحث عن العنوان ثم ينشئ اتصال HTTPS.','For example.org, the browser resolves the address before opening HTTPS.'],
  ['اشرح الفرق بين خطأ تعذر العثور على المضيف وخطأ الشهادة.','Explain how host-resolution errors differ from certificate errors.'],
  ['ما وظيفة DNS؟','What does DNS do?'],['ضغط الصور / Compress images','تشفير القرص / Encrypt storage','حل أسماء المضيفين / Resolve hostnames'],2],
 ['games',/ألعاب|العاب|game|unity|godot/iu,'الألعاب وتطويرها','Games and game development',
  ['تقيس FPS الإطارات في الثانية، أما زمن الإطار فيكشف التقطّع حتى عند متوسط FPS جيد.','FPS measures frames per second. Frame time can reveal stutter even with a good average.'],
  ['60 FPS تعادل نحو 16.7 مللي ثانية للإطار عند ثبات الحمل.','60 FPS is about 16.7 ms per frame when load is steady.'],
  ['قارن نفس المشهد قبل خفض الظلال وبعده مع إبقاء بقية الإعدادات ثابتة.','Compare the same scene before and after lowering shadows. Keep other settings fixed.'],
  ['زمن الإطار عند 60 FPS تقريبًا؟','Approximate frame time at 60 FPS?'],['16.7 ms','60 ms','600 ms'],0],
 ['ai',/ذكاء|نماذج|ai\b|artificial intelligence|machine learning/iu,'الذكاء الاصطناعي','Artificial intelligence',
  ['تتعلم النماذج أنماطًا من البيانات، وتقيس مجموعة اختبار منفصلة قدرتها على التعميم.','Models learn patterns from data; a separate test set checks generalization.'],
  ['قد تنجح على أمثلة التدريب كاملة وتفشل عند أمثلة جديدة.','A model can do perfectly on training examples and still fail on unseen examples.'],
  ['قسّم عشر أمثلة افتراضية إلى تدريب واختبار واشرح لماذا لا تخلط بينهما.','Split ten example records into training and test sets and explain why they stay separate.'],
  ['أي مجموعة تقيس الأداء على أمثلة غير مرئية؟','Which set measures performance on unseen examples?'],['التدريب / Training','الاختبار / Test','نسخة التدريب / Training copy'],1]
];

export function teacherCard(box,{make,button,say},topic=''){
 const select=make('select');
 select.setAttribute('aria-label',say('مجال الدرس','Lesson topic'));
 const content=make('div');
 for(const [id,,ar,en] of topics){const option=make('option',say(ar,en));option.value=id;select.append(option);}
 select.value=topics.find(row=>row[1].test(topic))?.[0]||'web';
 function draw(){
  const [,,, ,lesson,example,exercise,question,answers,correct]=topics.find(row=>row[0]===select.value);
  const quiz=make('fieldset'),legend=make('legend',say(...question)),result=make('p');
  result.setAttribute('role','status');
  quiz.append(legend);
  answers.forEach((answer,i)=>quiz.append(button(answer,()=>{
   result.textContent=i===correct?say('إجابة صحيحة. ','Correct. ')+say(...lesson):say('راجع المثال ثم أعد المحاولة.','Review the example and try again.');
  })));
  content.replaceChildren(make('p',say(...lesson)),make('p',say(...example)),make('p',say('تمرين: ','Exercise: ')+say(...exercise)),quiz,result);
 }
 select.onchange=draw;
 box.append(select,content);draw();
}
