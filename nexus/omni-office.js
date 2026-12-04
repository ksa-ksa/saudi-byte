import {strToU8,zipSync} from 'fflate';

const prefix='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const office='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const relationshipNamespace='http://schemas.openxmlformats.org/package/2006/relationships';
const typesNamespace='http://schemas.openxmlformats.org/package/2006/content-types';
const openXml='application/vnd.openxmlformats-officedocument';
const wordNamespace='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const sheetNamespace='http://schemas.openxmlformats.org/spreadsheetml/2006/main';

function xml(value) {
  return String(value??'').replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,'')
    .replace(/[&<>"]/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[character]));
}

function relationships(entries) {
  return '<Relationships xmlns="'+relationshipNamespace+'">'+entries.map(([id,type,target])=>
    '<Relationship Id="'+id+'" Type="'+office+'/'+type+'" Target="'+target+'"/>').join('')+'</Relationships>';
}

function officeFile(main,overrides,files) {
  const types='<Types xmlns="'+typesNamespace+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+
    overrides.map(([part,type])=>'<Override PartName="/'+part+'" ContentType="'+openXml+'.'+type+'+xml"/>').join('')+'</Types>';
  const entries={'[Content_Types].xml':types,'_rels/.rels':relationships([['rId1','officeDocument',main]]),...files};
  return zipSync(Object.fromEntries(Object.entries(entries).map(([name,text])=>[name,strToU8(prefix+text)])));
}

export function wordDocument(text) {
  const paragraphs=text.split(/\r?\n/).map(line=>{
    const direction=/\p{Script=Arabic}/u.test(line);
    return '<w:p>'+(direction?'<w:pPr><w:bidi/></w:pPr>':'')+'<w:r>'+(direction?'<w:rPr><w:rtl/></w:rPr>':'')+
      '<w:t xml:space="preserve">'+xml(line)+'</w:t></w:r></w:p>';
  }).join('');
  const main='word/document.xml';
  return officeFile(main,[[main,'wordprocessingml.document.main']],{
    [main]:'<w:document xmlns:w="'+wordNamespace+'"><w:body>'+paragraphs+'</w:body></w:document>'
  });
}

export function spreadsheet(rows) {
  const grid=rows.map((row,index)=>'<row r="'+(index+1)+'">'+row.map((value,column)=>
    '<c r="'+String.fromCharCode(65+column)+(index+1)+'" t="inlineStr"><is><t xml:space="preserve">'+xml(value)+'</t></is></c>'
  ).join('')+'</row>').join('');
  const main='xl/workbook.xml',sheet='xl/worksheets/sheet1.xml';
  return officeFile(main,[[main,'spreadsheetml.sheet.main'],[sheet,'spreadsheetml.worksheet']],{
    [main]:'<workbook xmlns="'+sheetNamespace+'" xmlns:r="'+office+'"><sheets><sheet name="Workspace" sheetId="1" r:id="rId1"/></sheets></workbook>',
    'xl/_rels/workbook.xml.rels':relationships([['rId1','worksheet','worksheets/sheet1.xml']]),
    [sheet]:'<worksheet xmlns="'+sheetNamespace+'"><sheetViews><sheetView workbookViewId="0" rightToLeft="1"/></sheetViews><sheetData>'+grid+'</sheetData></worksheet>'
  });
}
