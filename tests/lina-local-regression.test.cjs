'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '../nexus/nexus.js'), 'utf8');
const extract = name => {
  const match = source.match(new RegExp('^  function ' + name + '\\([^]*?^  }', 'm'));
  assert.ok(match, name + ' is part of the production script');
  return match[0];
};
const sink = { page: '', input: {} };
const sandbox = vm.createContext({
  say: ar => ar,
  heartPreview: false,
  sections: [['movies', 'الأفلام والمسلسلات', 'Movies'], ['anime', 'الأنمي', 'Anime']],
  sectionURL: name => '/#section=' + name,
  show: name => { sink.page = name; },
  get: () => sink.input,
  scan() {},
  updateRadar() {},
});
for (const name of ['route', 'watchIntent', 'spokenLanguageCommand', 'spokenText']) {
  vm.runInContext(extract(name), sandbox, { filename: 'nexus.js' });
}

const recent = [
  'أحدث الحلقات', 'آخر الإضافات', 'شو أضيف مؤخراً؟', 'احدث الحلقات المتوفرة', 'اخر الاضافات',
  'What are the latest episodes?', 'Recently added this week?', 'Tell me about the LATEST EPISODES',
];
const catalogue = [
  'وش الأفلام المتاحة في المكتبة؟', 'إيش المسلسلات الموجودة؟', 'أبي أنمي متاح',
  'ما هي الأفلام المتاحة؟', 'اعرض الانمي الموجود', 'ابغى مسلسلات موجودة في الموقع',
  'أبغى أفلام المكتبة', 'What anime is available?', 'Show movies in the library',
];
const independent = [
  'جرّبت تطبيق لينا', 'اعرض لي الملفات', 'مسلسل من خارج الكتالوج', 'كيف تعمل الترقية؟',
  'الرياضة والترفيه', 'طفل يسأل عن النجوم', 'Tell me about lyrics', 'What time is it?',
];
for (const [expected, cases] of [['recent', recent], ['catalogue', catalogue], ['', independent]]) {
  for (const value of cases) test('Watch intent ' + value, () => assert.equal(sandbox.watchIntent(value), expected));
}

const routes = [
  ['ابحثي عن Wi-Fi', 'search'], ['ابحث بالويب عن شاشة', 'search'], ['search for a film', 'search'],
  ['ابحث في الإنترنت عن المخرج', 'search'], ['فحص الجهاز', 'health'], ['فحص الاتصال', 'health'],
  ['صحة الجهاز', 'health'], ['device diagnostic', 'health'], ['افتح الرادار', 'radar'],
  ['حالة الخدمات', 'radar'], ['global radar', 'radar'], ['workspace', 'omni-tools'],
  ['رابط مشبوه', 'omni-tools'], ['مساحة العمل', 'omni-tools'], ['قارن ترقية', 'omni-tools'],
  ['أسعار ستيم', 'omni-tools'], ['توافق القطع', 'omni-tools'], ['open black box', 'blackbox'],
  ['سجل الأعطال', 'blackbox'], ['محرر الأكواد', 'workbench'], ['افحص JSON', 'workbench'],
  ['الإشعارات', 'tasks'], ['افتحي الأفلام', '/#section=movies'], ['open Anime', '/#section=anime'],
  ['قصي علي قصة', null],
];
for (const [value, expect] of routes) test('Local action ' + value, () => {
  sink.page = '';
  const result = sandbox.route(value);
  if (result?.run) {
    result.run();
    assert.equal(sink.page, expect);
  } else assert.equal(result?.href ?? null, expect);
});

const languageCases = [
  ['بدلي لغة الصوت إلى الإنجليزية', 'en-US'], ['يا لينا غيري لغة الصوت للعربية', 'ar-SA'],
  ['ممكن تكلمي بالإنجليزية', 'en-US'], ['أبي تغيري الصوت عربي', 'ar-SA'],
  ['لو سمحتي حولي إلى العربي', 'ar-SA'], ['غيري اللغة للإنجليزي', 'en-US'],
  ['خليك عربي', 'ar-SA'], ['تكلمي انقليزي', 'en-US'], ['بدلي الصوت إلى العربية', 'ar-SA'],
  ['تحدثي English', 'en-US'], ['Please switch to Arabic', 'ar-SA'],
  ['Can you switch your voice language to English?', 'en-US'], ['Could you speak in Arabic?', 'ar-SA'],
  ['Speak English please', 'en-US'], ['Talk in Arabic', 'ar-SA'],
  ['Change the spoken language to English', 'en-US'], ['Set your voice language to Arabic', 'ar-SA'],
  ['Lina, switch to English', 'en-US'], ['تعلمت الإنجليزية اليوم', null],
  ['ترجم إلى العربية هذه العبارة', null], ['Teach me English in Arabic', null],
  ['Tell me about English', null], ['تكلمي عن الرياض', null], ['ما معنى عربي؟', null], ['English', null],
];
for (const [value, expect] of languageCases) test('Voice language ' + value, () => assert.equal(sandbox.spokenLanguageCommand(value), expect));

const pronunciation = [
  ['## عنوان', 'عنوان'], ['> نص مقتبس', 'نص مقتبس'], ['- واحد\n- اثنان', 'واحد اثنان'],
  ['**مهم**', 'مهم'], ['_تنبيه_', 'تنبيه'], ['~~تغيير~~', 'تغيير'], ['`كلمة`', 'كلمة'],
  ['ابدأ\n```js\ncode\n```\nثم أكمل', 'ابدأ ثم أكمل'], ['[المصدر](https://example.com/page)', 'المصدر'],
  ['![الصورة](https://example.com/a.png)', 'الصورة'], ['شاهد https://example.com/long الآن', 'شاهد الآن'],
  ['زوروا www.example.com وبعدها عودوا', 'زوروا وبعدها عودوا'],
  ['قسم الأفلام /#section=movies هنا', 'قسم الأفلام هنا'], ['  مساحة   بين   الكلمات  ', 'مساحة بين الكلمات'],
  ['\n\nسطر أول\nثانٍ', 'سطر أول ثانٍ'], ['https://example.com', ''],
  ['شكراً، نشوفك!', 'شكراً، نشوفك!'], ['الميزانية ١٢٠٠ ريال', 'الميزانية ١٢٠٠ ريال'],
  ['1080p at 60 FPS', '1080p at 60 FPS'], ['TV & movies', 'TV & movies'],
  ['### مقدمة\nالشرح **واضح**', 'مقدمة الشرح واضح'], ['+ إضافة\n> توضيح', 'إضافة توضيح'],
  ['النتيجة: 2 + 2 = 4', 'النتيجة: 2 + 2 = 4'], ['[صفحة](https://example.com) ثم [أخرى](https://example.org)', 'صفحة ثم أخرى'],
  ['أضيف مؤخراً · Episode 2', 'أضيف مؤخراً · Episode 2'],
];
for (const [value, expect] of pronunciation) test('Spoken text ' + value, () => assert.equal(sandbox.spokenText(value), expect));
assert.equal(recent.length + catalogue.length + independent.length + routes.length + languageCases.length + pronunciation.length, 100);
