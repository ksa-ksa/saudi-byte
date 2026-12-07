import {strToU8,zipSync} from 'fflate';

const office='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const rels='http://schemas.openxmlformats.org/package/2006/relationships';
const types='http://schemas.openxmlformats.org/package/2006/content-types';
const esc=value=>value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/[&<>"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[char]);
const xml=body=>'<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+body;
const relations=items=>xml('<Relationships xmlns="'+rels+'">'+items.map(([id,type,to])=>'<Relationship Id="'+id+'" Type="'+office+'/'+type+'" Target="'+to+'"/>').join('')+'</Relationships>');
const content=items=>xml('<Types xmlns="'+types+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+items.map(([path,type])=>'<Override PartName="/'+path+'" ContentType="application/vnd.openxmlformats-officedocument.'+type+'+xml"/>').join('')+'</Types>');
const main=path=>relations([['rId1','officeDocument',path]]);

const wordNs='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
function documentParts(text){
  const paragraphs=text.split('\n').map(line=>'<w:p><w:r><w:t xml:space="preserve">'+esc(line)+'</w:t></w:r></w:p>').join('');
  return {
    '_rels/.rels':main('word/document.xml'),
    '[Content_Types].xml':content([['word/document.xml','wordprocessingml.document.main']]),
    'word/document.xml':xml('<w:document xmlns:w="'+wordNs+'"><w:body>'+paragraphs+'<w:sectPr><w:pgSz w:w="12240" w:h="15840"/></w:sectPr></w:body></w:document>')
  };
}

const sheetNs='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
function sheetParts(text){
  const rows=text.split('\n').slice(0,250).map((line,index)=>{
    const cells=line.split('\t').slice(0,26).map((value,column)=>'<c r="'+String.fromCharCode(65+column)+(index+1)+'" t="inlineStr"><is><t xml:space="preserve">'+esc(value)+'</t></is></c>').join('');
    return '<row r="'+(index+1)+'">'+cells+'</row>';
  }).join('');
  return {
    '_rels/.rels':main('xl/workbook.xml'),
    '[Content_Types].xml':content([['xl/workbook.xml','spreadsheetml.sheet.main'],['xl/worksheets/sheet1.xml','spreadsheetml.worksheet']]),
    'xl/workbook.xml':xml('<workbook xmlns="'+sheetNs+'" xmlns:r="'+office+'"><sheets><sheet name="Saudi Byte" sheetId="1" r:id="rId1"/></sheets></workbook>'),
    'xl/_rels/workbook.xml.rels':relations([['rId1','worksheet','worksheets/sheet1.xml']]),
    'xl/worksheets/sheet1.xml':xml('<worksheet xmlns="'+sheetNs+'"><sheetData>'+rows+'</sheetData></worksheet>')
  };
}

const presentation='http://schemas.openxmlformats.org/presentationml/2006/main';
const drawing='http://schemas.openxmlformats.org/drawingml/2006/main';
const slideOpen=name=>'<p:'+name+' xmlns:p="'+presentation+'" xmlns:a="'+drawing+'" xmlns:r="'+office+'">';
const group='<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>';
function slideParts(text){
  const slides=text.split(/\n\s*---\s*\n/).slice(0,20);
  const parts={
    '_rels/.rels':main('ppt/presentation.xml'),
    '[Content_Types].xml':content([['ppt/presentation.xml','presentationml.presentation.main'],...slides.map((_,i)=>['ppt/slides/slide'+(i+1)+'.xml','presentationml.slide'])]),
    'ppt/_rels/presentation.xml.rels':relations(slides.map((_,i)=>['rId'+(i+1),'slide','slides/slide'+(i+1)+'.xml'])),
    'ppt/presentation.xml':xml(slideOpen('presentation')+'<p:sldIdLst>'+slides.map((_,i)=>'<p:sldId id="'+(256+i)+'" r:id="rId'+(i+1)+'"/>').join('')+'</p:sldIdLst><p:sldSz cx="9144000" cy="5143500"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>')
  };
  for(const [i,slide] of slides.entries()){
    const lines=slide.split('\n').slice(0,12).map((line,j)=>'<a:p><a:pPr rtl="'+Number(/[\u0600-\u06ff]/.test(line))+'"/><a:r><a:rPr sz="'+(j===0?3200:2100)+'"/><a:t>'+esc(line)+'</a:t></a:r></a:p>').join('');
    parts['ppt/slides/slide'+(i+1)+'.xml']=xml(slideOpen('sld')+'<p:cSld><p:spTree>'+group+'<p:sp><p:nvSpPr><p:cNvPr id="2" name="Text"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="640080" y="640080"/><a:ext cx="7863840" cy="3863340"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr wrap="square"/><a:lstStyle/>'+lines+'</p:txBody></p:sp></p:spTree></p:cSld></p:sld>');
  }
  return parts;
}

export function officeFile(format,text){
  if(typeof text!=='string'||!text.trim()||text.length>22000)throw RangeError('document size');
  const parts=format==='docx'?documentParts(text):format==='xlsx'?sheetParts(text):format==='pptx'?slideParts(text):null;
  if(!parts)throw RangeError('format');
  return zipSync(Object.fromEntries(Object.entries(parts).map(([path,data])=>[path,strToU8(data)])),{level:3});
}

export function saveLocal(blob,name){
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download=name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
}

function openLibrary(){
  if(!globalThis.indexedDB) return Promise.reject(Error('unavailable'));
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('sb-intelligence-file-library',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('files',{keyPath:'id'});
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(Error('locked'));
    request.onsuccess=()=>resolve(request.result);
  });
}

async function libraryTransaction(mode,work){
  const db=await openLibrary();
  try{
    return await new Promise((resolve,reject)=>{
      const transaction=db.transaction('files',mode);
      const request=work(transaction.objectStore('files'));
      transaction.oncomplete=()=>resolve(request.result);
      transaction.onerror=()=>reject(transaction.error);
      transaction.onabort=()=>reject(transaction.error??Error('aborted'));
    });
  }finally{db.close();}
}

export const libraryLimits=Object.freeze({count:12,bytes:32*1024*1024,fileBytes:8*1024*1024});
const acceptable=/\.(?:pdf|jpe?g|png|webp|txt|tsv|docx|xlsx|pptx)$/i;
export const listLocalFiles=async()=>{
  const records=await libraryTransaction('readonly',store=>store.getAll());
  return records.map(({bytes,blob,...record})=>({...record,
    blob:blob??new Blob([bytes],{type:'application/octet-stream'})
  }));
};
export const removeLocalFile=id=>libraryTransaction('readwrite',store=>store.delete(id));

export const favoriteLocalFile=(id,star)=>libraryTransaction('readwrite',store=>{
  const request=store.get(id);
  request.onsuccess=()=>{
    if(request.result)store.put({...request.result,star});
    else store.transaction.abort();
  };
  return request;
});

export async function storeLocalFile(file,draft){
  if(!file||file.size<1||file.size>libraryLimits.fileBytes||!acceptable.test(file.name))throw RangeError('file limits');
  const name=file.name.replace(/[\\/\u0000-\u001F]/g,'_').slice(0,120);
  const bytes=await file.arrayBuffer();
  const db=await openLibrary();
  try{
    await new Promise((resolve,reject)=>{
      const transaction=db.transaction('files','readwrite');
      const store=transaction.objectStore('files');
      const request=store.getAll();
      request.onsuccess=()=>{
        const current=request.result;
        if(current.length>=libraryLimits.count||current.reduce((sum,item)=>sum+(item.bytes?.byteLength??item.blob?.size??0),bytes.byteLength)>libraryLimits.bytes){
          transaction.abort();
          return;
        }
        store.add({id:crypto.randomUUID(),name,created:Date.now(),bytes,...(draft&&typeof draft.text==='string'&&draft.text.length<=22000?{draft:{text:draft.text,format:draft.format}}:{})});
      };
      transaction.oncomplete=()=>resolve();
      transaction.onerror=()=>reject(transaction.error);
      transaction.onabort=()=>reject(transaction.error??RangeError('library limit'));
    });
  }finally{db.close();}
}
