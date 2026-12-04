import {PDFDocument} from 'pdf-lib';
import {strToU8,strFromU8,zipSync,unzipSync} from 'fflate';

const O='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const P='http://schemas.openxmlformats.org/package/2006/relationships';
const M='http://schemas.openxmlformats.org';
const decl='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const xml=value=>String(value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const rel=items=>'<Relationships xmlns="'+P+'">'+items.map(([id,type,path])=>'<Relationship Id="'+id+'" Type="'+O+'/'+type+'" Target="'+path+'"/>').join('')+'</Relationships>';
function office(path, main, other) {
  const files={'[Content_Types].xml':'<Types xmlns="'+M+'/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+[main,...other].filter(([,type])=>type).map(([file,type])=>'<Override PartName="/'+file+'" ContentType="application/vnd.openxmlformats-officedocument.'+type+'+xml"/>').join('')+'</Types>',
    '_rels/.rels':rel([['rId1','officeDocument',path]])};
  for(const [name,,data] of [main,...other])files[name]=data;
  return zipSync(Object.fromEntries(Object.entries(files).map(([name,data])=>[name,strToU8(decl+data)])));
}
export function spreadsheet(title,text) {
  const rows=parseCsv(text).slice(0,1000);
  const letters=i=>i<26?String.fromCharCode(65+i):letters(Math.floor(i/26)-1)+letters(i%26);
  const sheet='<worksheet xmlns="'+M+'/spreadsheetml/2006/main"><sheetData>'+rows.map((cells,i)=>'<row r="'+(i+1)+'">'+cells.slice(0,50).map((value,j)=>'<c r="'+letters(j)+(i+1)+'" t="inlineStr"><is><t xml:space="preserve">'+xml(value)+'</t></is></c>').join('')+'</row>').join('')+'</sheetData></worksheet>';
  const n=title.replace(/[\\/:?*\[\]]/g,'').slice(0,31)||'Sheet1';
  return office('xl/workbook.xml',['xl/workbook.xml','spreadsheetml.sheet.main','<workbook xmlns="'+M+'/spreadsheetml/2006/main" xmlns:r="'+O+'"><sheets><sheet name="'+xml(n)+'" sheetId="1" r:id="rId1"/></sheets></workbook>'],[
    ['xl/_rels/workbook.xml.rels','',rel([['rId1','worksheet','worksheets/sheet1.xml']])],
    ['xl/worksheets/sheet1.xml','spreadsheetml.worksheet',sheet],
  ]);
}
export function word(title,text,rtl) {
  const content=[title,...text.split(/\r?\n/)].map((line,i)=>'<w:p><w:pPr>'+(rtl?'<w:bidi/>':'')+'</w:pPr><w:r>'+(i===0||rtl?'<w:rPr>'+(i===0?'<w:b/>':'')+(rtl?'<w:rtl/>':'')+'</w:rPr>':'')+'<w:t xml:space="preserve">'+xml(line)+'</w:t></w:r></w:p>').join('');
  return office('word/document.xml',['word/document.xml','wordprocessingml.document.main','<w:document xmlns:w="'+M+'/wordprocessingml/2006/main"><w:body>'+content+'<w:sectPr/></w:body></w:document>'],[]);
}
export function slides(title,text,rtl) {
  const items=text.split(/\r?\n---\r?\n/).filter(Boolean).slice(0,25);
  if(!items.length)items.push('');
  const slide=title=>'<p:sld xmlns:p="'+M+'/presentationml/2006/main" xmlns:a="'+M+'/drawingml/2006/main"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/><p:sp><p:nvSpPr><p:cNvPr id="2" name="Text"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="500000" y="500000"/><a:ext cx="11192000" cy="5800000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr wrap="square"/><a:lstStyle/>'+title.map((value,i)=>'<a:p><a:pPr'+(rtl?' rtl="1" algn="r"':'')+'/><a:r><a:rPr sz="'+(i===0?'3200':'1800')+'"/><a:t>'+xml(value)+'</a:t></a:r></a:p>').join('')+'</p:txBody></p:sp></p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>';
  return office('ppt/presentation.xml',['ppt/presentation.xml','presentationml.presentation.main','<p:presentation xmlns:p="'+M+'/presentationml/2006/main" xmlns:r="'+O+'"><p:sldIdLst>'+items.map((_,i)=>'<p:sldId id="'+(256+i)+'" r:id="rId'+(i+1)+'"/>').join('')+'</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>'],[
    ['ppt/_rels/presentation.xml.rels','',rel(items.map((_,i)=>['rId'+(i+1),'slide','slides/slide'+(i+1)+'.xml']))],
    ...items.map((chunk,i)=>['ppt/slides/slide'+(i+1)+'.xml','presentationml.slide',slide([i===0?title: title+' · '+(i+1),...chunk.split(/\r?\n/).slice(0,16)])]),
  ]);
}
export function parseCsv(input){
  const rows=[];let row=[],field='',quoted=false;
  for(let i=0;i<input.length;i++){
    const c=input[i];
    if(c==='"'){if(quoted&&input[i+1]==='"'){field+='"';i++;}else if(quoted||!field)quoted=!quoted;else field+=c;}
    else if(!quoted&&c===','){row.push(field);field='';}
    else if(!quoted&&(c==='\r'||c==='\n')){if(c==='\r'&&input[i+1]==='\n')i++;rows.push([...row,field]);row=[];field='';}
    else field+=c;
  }
  if(quoted)throw new Error('Unclosed CSV quote');
  if(field||row.length)rows.push([...row,field]);
  return rows;
}
export async function pdfCopy(buffers,range){
  const out=await PDFDocument.create();
  for(const b of buffers){
    const doc=await PDFDocument.load(b);
    const count=doc.getPageCount();
    if(count>500)throw new Error('Maximum 500 pages per input');
    const pages=range?range.split(',').flatMap(token=>{
      const match=token.trim().match(/^(\d+)(?:-(\d+))?$/);
      if(!match)throw new Error('Invalid page range');
      const first=Number(match[1]),last=Number(match[2]||match[1]);
      if(first<1||last<first||last>count)throw new Error('Page range outside the file');
      return Array.from({length:last-first+1},(_,i)=>first+i-1);
    }):doc.getPageIndices();
    if(pages.length+out.getPageCount()>500)throw new Error('Maximum 500 output pages');
    for(const page of await out.copyPages(doc,pages))out.addPage(page);
  }
  return out.save();
}
export function documentText(buffer,ext) {
  if(!['docx','xlsx','pptx'].includes(ext))return strFromU8(new Uint8Array(buffer)).slice(0,24000);
  let budget=2500000;
  const files=unzipSync(new Uint8Array(buffer),{filter:file=>{
    if(!/^(word\/document|xl\/sharedStrings|xl\/worksheets\/sheet\d+|ppt\/slides\/slide\d+)\.xml$/.test(file.name)||file.originalSize>budget)return false;
    budget-=file.originalSize;return true;
  }});
  const result=[];
  for(const packed of Object.values(files)){
    const doc=new DOMParser().parseFromString(strFromU8(packed),'application/xml');
    for(const node of doc.getElementsByTagNameNS('*','t'))result.push(node.textContent);
  }
  return result.join('\n').slice(0,24000);
}
