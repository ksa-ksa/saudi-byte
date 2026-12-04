'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),dest=path.join(root,'public/assets/dhlive-preview');
const rev='4467e97cd97194c2c54762043cf121c6d313db12';
const files={
 'js/pako.min.js':'05a54a215321c86bb86d33a2a83de4bacefffa6b',
 'js/DHLiveMini.js':'8c824a3d0187aec4b4480b3c97fc1d0d1d01d8ce',
 'js/MiniLive2.js':'28cddecbf9eb14f709e73da88ae3e566288ef68b',
 'js/MiniMateLoader.js':'4a34e4a176ac58a364279cad8bedaf80928daf34',
 'DHLiveMini.wasm':'745fb2f4a85f5c398e1d0d40eea35103349c86b6',
 'common/bs_texture_halfFace.png':'f28a247372d66d4ffc6e7e48aadd7c469d4665f7'
};
(async()=>{
 for(const [file,sha] of Object.entries(files)){
  const target=path.join(dest,file);await fs.mkdir(path.dirname(target),{recursive:true});
  execFileSync('curl',['-fLsS','--retry','2','--connect-timeout','15','--max-time','120','--max-filesize','40000000','https://raw.githubusercontent.com/kleinlee/DH_live/'+rev+'/web_demo/static/'+file,'-o',target],{stdio:'inherit'});
  const bytes=await fs.readFile(target);const digest=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(digest!==sha)throw Error('DH upstream hash mismatch: '+file);
  if(file==='DHLiveMini.wasm'&&!WebAssembly.validate(bytes))throw Error('Invalid WASM');
  console.log('SB_DH_ASSET',file,bytes.length);
 }
 const engine=path.join(dest,'js/DHLiveMini.js');
 let glue=await fs.readFile(engine,'utf8');
 const anchorLine=glue.split('\n').filter(line=>line.includes('return new Function("body"'));
 if(anchorLine.length!==1)throw Error('Unexpected DH_live function wrapper');
 glue=glue.replace(anchorLine[0],'            var fn = function() { return body.apply(this, arguments); }; Object.defineProperty(fn, "name", {value:name, configurable:true}); return fn;');
 await fs.writeFile(engine,glue);
 const loader=path.join(dest,'js/MiniMateLoader.js');
 let source=await fs.readFile(loader,'utf8');
 const anchor=/document\.addEventListener\('DOMContentLoaded', function \(\) \{\s*init\(\);\s*\}\);/;
 if(!anchor.test(source))throw Error('Unexpected loader entry');
 await fs.writeFile(loader,source.replace(anchor,'// Saudi Byte: initialize only after explicit user interaction.'));
 const renderer=path.join(dest,'js/MiniLive2.js');
 source=await fs.readFile(renderer,'utf8');
 // Do not remove the provider watermark or modify the authorization checks.
 source=source.replace('alert("DH_live前端版本不对，请检查")','throw Error("DH_live model version rejected")');
 await fs.writeFile(renderer,source);
 await fs.writeFile(path.join(dest,'UPSTREAM.txt'),'DH_live by kleinlee. Source: https://github.com/kleinlee/DH_live/tree/'+rev+'\nREADME states MIT; upstream avatar authorization may apply for commercial use. Evaluation only, preserve branding.\n');
 const zip=path.join(dest,'LINA_REAL_FACE_V2_ASSETS.zip');
 const packaged=await fs.readFile(zip).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
 if(packaged){
  if(packaged.length!==451283||crypto.createHash('sha256').update(packaged).digest('hex')!=='fc6190801b22761bb0bbd724ec4fb0983567b3ffcfda0a77a40f5eeede58cd5c')throw Error('Approved Lina package checksum mismatch');
  const page=path.join(root,'public/ai-assistant.html'),preview=await fs.readFile(path.join(dest,'index.html'),'utf8');
  const html=await fs.readFile(page,'utf8');
  if(!html.includes('</head>')||!preview.includes('</style>'))throw Error('Missing assistant entry anchor');
  const style='body.lite .lina-face-wrap .sb-lina-live-frame{position:absolute;inset:0;width:100%;height:100%;border:0;opacity:0;pointer-events:none;z-index:2;background:#10090c}body.lite .sb-live-avatar-ready .sb-lina-live-frame{opacity:1}';
  const embeddedStyle='html,body,main,.grid,.grid>section:first-child,.stage{width:100%!important;height:100%!important;margin:0!important;padding:0!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important;display:block!important;border:0!important;border-radius:0!important;overflow:hidden!important;background:#10090c!important}main>header,.grid>section:nth-child(2),.grid>section:first-child>.pad,#mode{display:none!important}.stage img,.stage canvas{object-fit:contain!important}';
  await fs.writeFile(page,html.replace('</head>','<style id="sb-lina-embedded-style">'+style+'</style><script defer src="/assets/dhlive-preview/sb-lina-bridge.js?v=3"></script></head>'));
  await fs.writeFile(path.join(dest,'avatar.html'),preview.replace('</style>',embeddedStyle+'</style>').replace('sb-dh-adapter.js?v=5.1','sb-dh-adapter.js?v=5.2').replace('<title>LINA · REAL FACE V5 | SAUDI BYTE</title>','<title>Lina portrait</title>'));
  execFileSync(process.execPath,[path.join(root,'scripts/test-lina-embedded.cjs')],{stdio:'inherit',timeout:90000});
  console.log('SB_LINA_HOSTED_READY: verified package; embedded avatar in original assistant; no redirect');

 }else console.log('SB_LINA_HOSTED_PENDING: add approved ZIP to assets/dhlive-preview; original assistant remains default');
 console.log('SB_DH_ENGINE_READY',rev);
})().catch(e=>{console.error(e);process.exitCode=1;});
