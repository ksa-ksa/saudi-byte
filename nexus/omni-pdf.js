const moduleURL='/nexus/pdf/pdfjs.mjs';

export async function scannedPdfImage(file,signal,startPage=1) {
  const timeout=AbortSignal.any([signal,AbortSignal.timeout(12000)]);
  const {getDocument,PDFWorker}=await import(moduleURL);
  timeout.throwIfAborted();
  const data=new Uint8Array(await file.arrayBuffer());
  timeout.throwIfAborted();
  const port=new Worker(moduleURL,{type:'module'});
  const worker=await PDFWorker.create({port});
  const loading=getDocument({data,worker,enableXfa:false,useWasm:false,isEvalSupported:false,useSystemFonts:false,
    disableFontFace:true,disableAutoFetch:true,maxImageSize:8000000,canvasMaxAreaInBytes:24000000,stopAtErrors:true});
  const release=()=>{port.terminate();void loading.destroy().catch(()=>{});};
  timeout.addEventListener('abort',release,{once:true});
  const canvases=[];
  try{
    const pdf=await loading.promise;
    timeout.throwIfAborted();
    if(!Number.isInteger(startPage)||startPage<1||startPage>pdf.numPages)throw Error('pdf_page_range');
    for(let number=startPage;number<=Math.min(pdf.numPages,startPage+1);number++){
      const page=await pdf.getPage(number);
      const native=page.getViewport({scale:1});
      const viewport=page.getViewport({scale:Math.min(4,1400/Math.max(native.width,native.height))});
      if(!Number.isFinite(viewport.width)||!Number.isFinite(viewport.height)||viewport.width<1||viewport.height<1)throw Error('pdf_render');
      const canvas=document.createElement('canvas');
      canvas.width=Math.ceil(viewport.width);
      canvas.height=Math.ceil(viewport.height);
      const job=page.render({canvas,viewport,annotationMode:0,background:'#ffffff'});
      const cancel=()=>job.cancel();
      timeout.addEventListener('abort',cancel,{once:true});
      try{await job.promise;}finally{timeout.removeEventListener('abort',cancel);}
      timeout.throwIfAborted();
      canvases.push(canvas);
      page.cleanup();
    }
    if(!canvases.length)throw Error('pdf_render');
    const grid=document.createElement('canvas');
    grid.width=Math.max(...canvases.map(canvas=>canvas.width));
    grid.height=canvases.reduce((height,canvas)=>height+canvas.height+34,0);
    const pen=grid.getContext('2d');
    pen.fillStyle='#fff';pen.fillRect(0,0,grid.width,grid.height);
    pen.fillStyle='#111';pen.font='18px sans-serif';
    let offset=0;
    for(const [index,canvas] of canvases.entries()){
      pen.fillText('PDF page '+(startPage+index),12,offset+23);
      pen.drawImage(canvas,0,offset+34);
      offset+=canvas.height+34;
    }
    const jpeg=grid.toDataURL('image/jpeg',.83).split(',')[1];
    if(!jpeg||jpeg.length>2600000)throw Error('pdf_render');
    return {attachment:{mime:'image/jpeg',data:jpeg},count:canvases.length,total:pdf.numPages,startPage};
  }catch(error){
    signal.throwIfAborted();
    if(error.message==='pdf_page_range')throw error;
    throw Error('pdf_render',{cause:error});
  }finally{
    timeout.removeEventListener('abort',release);
    release();
    for(const canvas of canvases){canvas.width=0;canvas.height=0;}
  }
}
