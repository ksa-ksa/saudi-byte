'use strict';

const IMAGE_TYPES = new Set(['image/jpeg','image/png','image/webp']);
const groqVisionModel = 'meta-llama/llama-4-scout-17b-16e-instruct';

function capabilities(env) {
  const gemini = Boolean(env.SB_AI_API_KEY?.trim() && env.SB_AI_MODEL?.trim());
  const groq = Boolean(env.SB_GROQ_API_KEY?.trim());
  const assistant = Boolean(gemini || groq || env.SB_OPENROUTER_API_KEY?.trim());
  return {assistant, document:assistant, vision:gemini || groq, transcription:groq};
}

function imageMatches(mime, bytes) {
  if (mime === 'image/jpeg') return bytes[0]===255 && bytes[1]===216 && bytes[2]===255;
  if (mime === 'image/png') return bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  return bytes.toString('ascii',0,4)==='RIFF' && bytes.toString('ascii',8,12)==='WEBP';
}

async function parseAttachment(attachment, signal) {
  if (!attachment || typeof attachment.data!=='string' || attachment.data.length>2700000
      || !/^[A-Za-z0-9+/]+={0,2}$/.test(attachment.data) || attachment.data.length%4!==0) throw Error('invalid_attachment');
  const {mime}=attachment;
  const bytes=Buffer.from(attachment.data,'base64');
  if (!bytes.length || bytes.length>2000000) throw Error('invalid_attachment');
  if (IMAGE_TYPES.has(mime)) {
    if (!imageMatches(mime,bytes)) throw Error('invalid_attachment');
    return {image:{mime,data:attachment.data}};
  }
  if (mime==='text/plain') {
    const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes).trim();
    if (text.includes('\0') || !text) throw Error('invalid_attachment');
    return {text:text.slice(0,12000),truncated:text.length>12000};
  }
  if (mime!=='application/pdf' || bytes.toString('ascii',0,5)!=='%PDF-') throw Error('invalid_attachment');
  const {getDocument}=await import('unpdf/pdfjs');
  signal.throwIfAborted();
  const task=getDocument({data:Uint8Array.from(bytes),isEvalSupported:false,stopAtErrors:true,useSystemFonts:false,disableFontFace:true,disableAutoFetch:true});
  const timeout=AbortSignal.any([signal,AbortSignal.timeout(5500)]);
  const stop=()=>{void task.destroy().catch(()=>{});};
  timeout.addEventListener('abort',stop,{once:true});
  try {
    const pdf=await task.promise;
    const pages=Math.min(pdf.numPages,20);
    let text='',processed=0;
    for(let page=1;page<=pages;page++){
      timeout.throwIfAborted();
      const selected=await pdf.getPage(page);
      const {items}=await selected.getTextContent();
      const content=items.map(item=>typeof item.str==='string'?item.str:'').join(' ').trim();
      if(content)text+='\n[Page '+page+'] '+content;
      processed++;
      if(text.length>=12000)break;
    }
    if(!text.trim())throw Error('pdf_no_text');
    return {text:text.slice(0,12000),truncated:processed<pdf.numPages || text.length>12000};
  } finally {
    timeout.removeEventListener('abort',stop);
    await task.destroy();
  }
}

module.exports={capabilities,parseAttachment,groqVisionModel};
