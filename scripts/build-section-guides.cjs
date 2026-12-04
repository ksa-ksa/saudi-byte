'use strict';

const fs = require('node:fs');
const path = require('node:path');
const out = path.join(__dirname, '../public');
const site = 'https://saudi-byte.vercel.app';
const indexable = process.env.VERCEL_ENV === 'production';
const sections = [
  ['games', 'مكتبة ألعاب Steam', 'اكتشف ألعاب الكمبيوتر وابحث بالاسم والتصنيف. راجع متطلبات التشغيل والسعر في صفحة اللعبة قبل الشراء.', 'games'],
  ['software', 'برامج ويندوز والأدوات', 'اعثر على أدوات الإنتاجية وضغط الملفات والحماية والمونتاج. تعرض بطاقة البرنامج المصدر والترخيص المتاح في الدليل.', 'apps'],
  ['deals', 'عروض Steam والمجانيات', 'استعرض الخصومات الحالية وألعاب Steam المجانية. راجع السعر النهائي والتوفر في حسابك، فقد يختلفان حسب المنطقة.', 'deals'],
  ['pc-tools', 'تجميع وفحص الكمبيوتر', 'قارن مقبس المعالج والذاكرة وأبعاد القطع والطاقة والميزانية. الأدوات تقديرية وتعتمد على المواصفات المدخلة.', 'lab&sb-tool=sb-builder'],
];
const folder = path.join(out, 'sections');
fs.mkdirSync(folder, {recursive:true});

for (const [slug, title, description, section] of sections) {
  const url = site + '/sections/' + slug + '.html';
  const launch = '/?sb-section=' + section.replaceAll('&', '&amp;');
  const robots = indexable ? '' : '<meta name="robots" content="noindex,nofollow">';
  fs.writeFileSync(path.join(folder, slug + '.html'), `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | سعودي بايت</title><meta name="description" content="${description}">${robots}
<link rel="canonical" href="${url}"><link rel="stylesheet" href="/assets/trust-v3/trust.css">
<meta property="og:title" content="${title} | سعودي بايت"><meta property="og:description" content="${description}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${site}/assets/pwa93/icon-512.png">
</head><body class="sb-info-page"><header><a class="brand" href="/">SAUDI <em>BYTE</em></a><a href="/">العودة للرئيسية</a></header>
<main><div class="hero-info"><h1>${title}</h1><p>${description}</p><a class="button" href="${launch}">فتح القسم</a></div></main>
<footer><nav class="sb-trust-links" aria-label="أدلة الأقسام">${sections.filter(group=>group[0]!==slug).map(([id,name])=>`<a href="/sections/${id}.html">${name}</a>`).join('')}</nav></footer></body></html>`);
}

const sitemapFile = path.join(out, 'sitemap.xml');
const sitemap = fs.readFileSync(sitemapFile, 'utf8');
fs.writeFileSync(sitemapFile, indexable
  ? sitemap.replace('</urlset>', sections.map(([slug])=>`  <url><loc>${site}/sections/${slug}.html</loc></url>`).join('\n')+'\n</urlset>')
  : '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n');
if (!indexable) fs.writeFileSync(path.join(out, 'robots.txt'), 'User-agent: *\nAllow: /\n');
