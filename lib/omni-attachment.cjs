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

const officeTypes={
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document':'word',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'excel'
};
function xmlText(input){
  const replacements={amp:'&',lt:'<',gt:'>',apos:"'",quot:'"'};
  return input.replace(/&#(x[0-9a-f]+|[0-9]+);|&(amp|lt|gt|apos|quot);/gi,(_,code,entity)=>{
    if(entity)return replacements[entity.toLowerCase()];
    const point=code[0].toLowerCase()==='x'?parseInt(code.slice(1),16):Number(code);
    return Number.isInteger(point)&&point>0&&point<=0x10ffff&&! (point>=0xd800&&point<=0xdfff)?String.fromCodePoint(point):'�';
  });
}
function fragments(xml,expression){
  return [...xml.matchAll(expression)].map(match=>xmlText(match[1]));
}
function officeDocument(bytes,type,signal){
  if(bytes[0]!==0x50||bytes[1]!==0x4b)throw Error('invalid_attachment');
  const {unzipSync}=require('fflate');
  let declared=0;
  const wanted=type==='word'?/^word\/document\.xml$/:/^xl\/(?:sharedStrings\.xml|worksheets\/sheet\d+\.xml)$/;
  const decoder=new TextDecoder();
  const archive=unzipSync(bytes,{filter(entry){
    signal.throwIfAborted();
    if(!wanted.test(entry.name))return false;
    declared+=entry.originalSize;
    if(declared>1600000)throw Error('office_limit');
    return true;
  }});
  let text='';
  const get=name=>archive[name]?decoder.decode(archive[name]):'';
  if(type==='word'){
    const xml=get('word/document.xml');
    if(!xml)throw Error('invalid_attachment');
    text=[...xml.matchAll(/<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g)].map(row=>fragments(row[1],/<w:t(?:\s[^>]*)?>([^<]*)<\/w:t>/g).join('')).join('\n');
  }else{
    const strings=[...get('xl/sharedStrings.xml').matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)].map(entry=>fragments(entry[1],/<t(?:\s[^>]*)?>([^<]*)<\/t>/g).join(''));
    const sheets=Object.keys(archive).filter(name=>name.startsWith('xl/worksheets/')).sort().slice(0,12);
    for(const name of sheets){
      signal.throwIfAborted();
      text+='\n['+name.split('/').at(-1)+']\n';
      let lines=0;
      for(const row of get(name).matchAll(/<row(?:\s[^>]*)?>([\s\S]*?)<\/row>/g)){
        if(lines++>=150)break;
        const cells=[...row[1].matchAll(/<c(\s[^>]*)?>([\s\S]*?)<\/c>/g)].slice(0,35).map(cell=>{
          const attrs=cell[1]||'', content=cell[2], value=fragments(content,/<v>([^<]*)<\/v>/g)[0]||'';
          const address=attrs.match(/\br="([A-Z]+\d+)"/)?.[1]||'';
          const result=/\bt="s"/.test(attrs)?strings[Number(value)]||'':(/\bt="inlineStr"/.test(attrs)?fragments(content,/<t(?:\s[^>]*)?>([^<]*)<\/t>/g).join(''):value);
          return address+': '+result;
        });
        if(cells.length)text+=cells.join(' | ')+'\n';
        if(text.length>=12000)break;
      }
      if(text.length>=12000)break;
    }
  }
  if(!text.trim())throw Error('office_no_text');
  return {text:text.slice(0,12000),truncated:type==='excel'||text.length>12000};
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
  if (Object.hasOwn(officeTypes,mime))return officeDocument(bytes,officeTypes[mime],signal);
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
