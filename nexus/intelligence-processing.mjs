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
