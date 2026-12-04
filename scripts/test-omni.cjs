'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
const {strToU8,zipSync}=require('fflate');
const {parseAttachment,capabilities,groqVisionModel}=require('../lib/omni-attachment.cjs');

function fixturePdf() {
  const line='BT /F1 16 Tf 20 40 Td (Nexus archive has 57 records) Tj ET';
  const objects=[
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 500 100] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length '+line.length+' >>\nstream\n'+line+'\nendstream'
  ];
  let file='%PDF-1.4\n';
  const offsets=objects.map((body,i)=>{
    const position=file.length;
    file+=(i+1)+' 0 obj\n'+body+'\nendobj\n';
    return position;
  });
  const table=file.length;
  file+='xref\n0 6\n0000000000 65535 f \n'+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('');
  file+='trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+table+'\n%%EOF';
  return Buffer.from(file).toString('base64');
}

test('Omni validates attachments and extracts bounded text',async()=>{
  const signal=new AbortController().signal;
  assert.deepEqual(capabilities({SB_GROQ_API_KEY:'fixture'}),{assistant:true,document:true,vision:true,transcription:true});
  await assert.rejects(parseAttachment({mime:'image/png',data:Buffer.from('not an image').toString('base64')},signal),/invalid_attachment/);
  const text=await parseAttachment({mime:'text/plain',data:Buffer.from('α'.repeat(13000)).toString('base64')},signal);
  assert.equal(text.text.length,12000);
  assert.equal(text.truncated,true);
  const pdf=await parseAttachment({mime:'application/pdf',data:fixturePdf()},signal);
  assert.match(pdf.text,/Nexus archive has 57 records/);
  assert.equal(pdf.truncated,false);
  const office=(mime,files)=>parseAttachment({mime,data:Buffer.from(zipSync(
    Object.fromEntries(Object.entries(files).map(([name,value])=>[name,strToU8(value)]))
  )).toString('base64')},signal);
  const word='application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  const sheet='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  assert.equal((await office(word,{'word/document.xml':'<w:p><w:r><w:t>سعودي &amp; بايت</w:t></w:r></w:p>'})).text,'سعودي & بايت');
  assert.match((await office(sheet,{
    'xl/sharedStrings.xml':'<sst><si><t>ميزانية</t></si></sst>',
    'xl/worksheets/sheet1.xml':'<worksheet><row><c r="A1" t="s"><v>0</v></c><c r="B1"><v>450</v></c></row></worksheet>'
  })).text,/A1: ميزانية \| B1: 450/);
  await assert.rejects(office(word,{'word/document.xml':' '.repeat(1600001)}),/office_limit/);
});

test('Omni scopes modality, consent and cloud routing',async()=>{
  const backup=global.fetch;
  process.env.SB_GROQ_API_KEY='fixture';
  delete process.env.SB_AI_API_KEY;
  delete process.env.SB_OPENROUTER_API_KEY;
  const run=require('../api/sb-ai-beta');
  const requests=[];
  global.fetch=async (url, options)=>{
    assert.equal(new URL(url).host,'api.groq.com');
    requests.push(JSON.parse(options.body));
    return {ok:true,json:async()=>({choices:[{message:{content:'provider response fixture'}}]})};
  };
  async function call(body) {
    const res={code:200,setHeader(){},status(code){this.code=code;return this;},json(data){this.data=data;}};
    await run({method:'POST',headers:{host:'nexus.example',origin:'https://nexus.example'},body:{lang:'en',question:'Summarize this attachment',mode:'omni',...body}},res);
    return res;
  }
  try {
    assert.equal((await call({})).data.error,'consent');
    const pdf=await call({consent:true,attachment:{mime:'application/pdf',data:fixturePdf()}});
    assert.equal(pdf.data.provider,'groq');
    assert.match(requests[0].messages.at(-1).content,/57 records/);
    const image=await call({consent:true,attachment:{mime:'image/png',data:'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+dZ1kAAAAASUVORK5CYII='}});
    assert.equal(image.data.provider,'groq_vision');
    assert.equal(requests[1].model,groqVisionModel);
    assert.match(requests[1].messages.at(-1).content[1].image_url.url,/^data:image\/png;base64,/);
    await call({
      consent:true,question:'النافذة مفتوحة والباب مغلق.',lang:'ar',
      omniProfile:{mode:'translate',target:'en'},
      history:[{role:'user',text:'unrelated chat context'}]
    });
    const translation=requests.at(-1).messages;
    assert.equal(translation.length,2);
    assert.match(translation[0].content,/translator.*English.*translation alone/);
    assert.match(translation[1].content,/Source text to translate.*النافذة/);
  }finally {
    global.fetch=backup;
    delete process.env.SB_GROQ_API_KEY;
  }
});
