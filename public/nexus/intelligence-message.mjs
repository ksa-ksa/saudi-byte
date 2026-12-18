const svgNamespace='http://www.w3.org/2000/svg';

export function messageIcon(document,name,namespace='sbi-'){
  const svg=document.createElementNS(svgNamespace,'svg');
  const use=document.createElementNS(svgNamespace,'use');
  use.setAttribute('href','#i-'+namespace+name);
  svg.setAttribute('aria-hidden','true');
  svg.append(use);
  return svg;
}

function label(button,ar,en){
  button.dataset.labelAr=ar;
  button.dataset.labelEn=en;
  const value=button.ownerDocument.documentElement.lang==='ar'?ar:en;
  button.setAttribute('aria-label',value);
  button.title=value;
}

export function localizeMessageControls(document){
  for(const button of document.querySelectorAll('.sbi-message-actions button')){
    label(button,button.dataset.labelAr,button.dataset.labelEn);
  }
  for(const time of document.querySelectorAll('.sbi-message time')){
    time.textContent=formatTime(new Date(time.dateTime),document);
  }
}

function formatTime(time,document){
  return new Intl.DateTimeFormat(document.documentElement.lang==='ar'?'ar':'en-GB',{
    hour:'2-digit',minute:'2-digit',hour12:false
  }).format(time);
}

export function appendMessage(chat,persona,role,text,{onRetry,recordTime=true}={}){
  const document=chat.ownerDocument;
  const row=document.createElement('article');
  row.className='sbi-message sbi-message-'+role;
  const avatar=document.createElement('span');
  avatar.className='sbi-message-avatar';
  avatar.setAttribute('aria-hidden','true');
  avatar.append(messageIcon(document,role==='assistant'?'message':'visitor',role==='assistant'?'':'sbi-'));
  const body=document.createElement('div');
  body.className='sbi-message-body';
  const bubble=document.createElement('div');
  bubble.className='sbi-bubble';
  const line=document.createElement('p');
  line.className=role;
  line.dir='auto';
  line.textContent=text;
  bubble.append(line);
  if(recordTime){
    const date=new Date();
    const time=document.createElement('time');
    time.dateTime=date.toISOString();
    time.textContent=formatTime(date,document);
    bubble.append(time);
  }
  body.append(bubble);
  if(role==='assistant'){
    const actions=document.createElement('div');
    actions.className='sbi-message-actions';
    const copy=document.createElement('button');
    const status=document.createElement('span');
    status.className='visually-hidden';
    status.setAttribute('role','status');
    copy.type='button';
    copy.append(messageIcon(document,'copy'));
    label(copy,'نسخ الرد','Copy reply');
    copy.onclick=async()=>{
      let result;
      try{
        await document.defaultView.navigator.clipboard.writeText(line.textContent);
        result=['تم النسخ','Copied'];
      }catch{
        result=['تعذّر النسخ','Could not copy'];
      }
      label(copy,...result);
      status.textContent=copy.getAttribute('aria-label');
      copy.dataset.copyResult=result[1]==='Copied'?'success':'error';
    };
    actions.append(copy);
    if(onRetry){
      const retry=document.createElement('button');
      retry.type='button';
      retry.append(messageIcon(document,'retry'));
      label(retry,'إعادة توليد الرد','Regenerate reply');
      retry.onclick=()=>onRetry(line,retry);
      actions.append(retry);
    }
    actions.append(status);
    body.append(actions);
  }
  row.append(avatar,body);
  chat.append(row);
  chat.scrollTop=chat.scrollHeight;
  return line;
}
