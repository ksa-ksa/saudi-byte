const fs=require('node:fs');
const esbuild=require('esbuild');
fs.mkdirSync('dist',{recursive:true});
for(const name of ['index.html','app.js','style.css','one.js','tools.js','privacy.html'])fs.copyFileSync(name,'dist/'+name);
esbuild.buildSync({entryPoints:['src/documents.js','src/qr.js'],bundle:true,minify:true,format:'esm',outdir:'dist/modules',target:'es2022'});
