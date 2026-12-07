import {PDFDocument} from 'pdf-lib';

const canvasBlob=(canvas,type,quality)=>new Promise((resolve,reject)=>
  canvas.toBlob(blob=>blob?resolve(blob):reject(Error('encode')),type,quality));

async function imageCanvas(file,max=6000){if(!file||file.size<1||file.size>20*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('file');let bitmap,url;try{if(globalThis.createImageBitmap){try{bitmap=await createImageBitmap(file)}catch{}}if(!bitmap){url=URL.createObjectURL(file);bitmap=new Image();bitmap.src=url;await bitmap.decode()}const w=bitmap.width,h=bitmap.height;if(!w||!h||w*h>24000000)throw Error('dimensions');const scale=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));const ctx=c.getContext('2d');ctx.drawImage(bitmap,0,0,c.width,c.height);return c}finally{bitmap?.close?.();if(url)URL.revokeObjectURL(url)}}

export async function convertImage(file,{type='image/jpeg',quality=.82,max=1600}={}){
  if(!['image/jpeg','image/png','image/webp'].includes(type)||!Number.isInteger(max)||max<1||max>6000||!Number.isFinite(quality)||quality<.1||quality>1)throw Error('options');
  const canvas=await imageCanvas(file,max);
  if(type==='image/jpeg'){
    const context=canvas.getContext('2d');
    context.globalCompositeOperation='destination-over';
    context.fillStyle='#fff';
    context.fillRect(0,0,canvas.width,canvas.height);
  }
  const blob=await canvasBlob(canvas,type,quality);
  if(blob.type!==type)throw Error('unsupported');
  const extension={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[type];
  return {blob,name:'saudi-byte-image.'+extension,width:canvas.width,height:canvas.height};
}

export function pageIndices(value,total){const arr=[];if(!value.trim())throw Error('range');for(const x of value.trim().split(',')){const m=x.trim().match(/^(\d+)(?:-(\d+))?$/);if(!m)throw Error('range');const a=Number(m[1]),b=Number(m[2]||m[1]);if(a<1||b<a||b>total||arr.length+b-a+1>500)throw Error('range');for(let i=a;i<=b;i++)arr.push(i-1)}return [...new Set(arr)]}

export async function processPDF(files,range=null){
  if(!files.length||files.length>10||range!==null&&files.length!==1||files.reduce((sum,file)=>sum+file.size,0)>40*1024*1024)throw Error('limits');
  const out=await PDFDocument.create();
  let count=0;
  for(const file of files){
    const doc=await PDFDocument.load(await file.arrayBuffer(),{updateMetadata:false});
    const pages=doc.getPageCount();
    if(pages>500)throw Error('pages');
    const indices=range===null?doc.getPageIndices():pageIndices(range,pages);
    count+=indices.length;
    if(count>500)throw Error('pages');
    for(const page of await out.copyPages(doc,indices))out.addPage(page);
  }
  if(!count)throw Error('empty');
  return {blob:new Blob([await out.save()],{type:'application/pdf'}),name:'saudi-byte-'+(range===null?'merged':'pages')+'.pdf',count};
}

export async function previewOffice(blob,name){
  const {unzipSync}=await import('fflate');
  let bytes=0;
  const allowed=/\.docx$/i.test(name)?/^word\/document\.xml$/:/\.xlsx$/i.test(name)?
    /^xl\/(?:sharedStrings|worksheets\/sheet\d+)\.xml$/:/^ppt\/slides\/slide\d+\.xml$/;
  const files=unzipSync(new Uint8Array(await blob.arrayBuffer()),{filter(entry){
    if(!allowed.test(entry.name))return false;
    bytes+=entry.originalSize;
    if(bytes>1600000)throw Error('size');
    return true;
  }});
  const decode=new TextDecoder();
  // Read text nodes from a bounded, detached ZIP payload. Leave XML markup out of the DOM.
  const values=(xml,tag)=>[...xml.matchAll(new RegExp('<'+tag+'(?:\\s[^>]*)?>([^<]*)</'+tag+'>','g'))].map(m=>
    m[1].replace(/&(amp|lt|gt|quot|apos);/g,(_,key)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"})[key]));
  const text=path=>decode.decode(files[path]);
  const shared=files['xl/sharedStrings.xml']?[...text('xl/sharedStrings.xml').matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)]
    .map(item=>values(item[1],'t').join('')):[];
  return Object.keys(files).filter(path=>path!=='xl/sharedStrings.xml').sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).slice(0,20)
    .map(path=>{
      const xml=text(path);
      if(path.startsWith('word/'))return [...xml.matchAll(/<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g)].map(row=>values(row[1],'w:t').join('')).join('\n');
      if(path.startsWith('ppt/'))return values(xml,'a:t').join('\n');
      return [...xml.matchAll(/<row(?:\s[^>]*)?>([\s\S]*?)<\/row>/g)].slice(0,100).map(row=>
        [...row[1].matchAll(/<c(\s[^>]*)?>([\s\S]*?)<\/c>/g)].map(cell=>{
          const value=values(cell[2],'v')[0]??'';
          if(/\bt="s"/.test(cell[1]??''))return shared[Number(value)]??'';
          return values(cell[2],'t').join('')||value;
        }).join('\t')).join('\n');
    }).join('\n\n').trim().slice(0,12000);
}
