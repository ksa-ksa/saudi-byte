const fs=require('node:fs');
const esbuild=require('esbuild');
fs.mkdirSync('dist',{recursive:true});
for(const name of ['app.js','style.css','one.js','tools.js','privacy.html'])fs.copyFileSync(name,'dist/'+name);
const catalogue=fs.readFileSync('app.js','utf8').match(/^const GROUPS=(.+);$/m);
const groups=JSON.parse(catalogue[1]);
const escape=value=>String(value).replace(/[&<>]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[char]);
const worlds=groups.map(([,name,,icon,tools])=>
  `<button class="world" type="button"><span>${escape(icon)}</span><strong>${escape(name)}</strong><small>${tools.filter(tool=>tool[3]==='live').length} أداة جاهزة</small></button>`
).join('');
const index=fs.readFileSync('index.html','utf8').replace('id="worlds"></div>',`id="worlds">${worlds}</div>`);
fs.writeFileSync('dist/index.html',index);
esbuild.buildSync({entryPoints:['src/documents.js','src/qr.js'],bundle:true,minify:true,format:'esm',outdir:'dist/modules',target:'es2022'});
