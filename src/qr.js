import QRCode from 'qrcode';
export async function qrImage(canvas,text){
  if(!text||text.length>1000)throw new Error('Enter 1–1000 characters');
  return QRCode.toCanvas(canvas,text,{width:320,margin:3,errorCorrectionLevel:'M'});
}
