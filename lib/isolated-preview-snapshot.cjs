'use strict';

const {brotliDecompressSync}=require('node:zlib');
const previewProject='prj_OpZrwSqHgUWt43s3Q28lTxvNkP8i';
let previous, configured=false;

function isolatedSnapshot(){
 if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_PROJECT_ID!==previewProject||
    process.env.VERCEL_GIT_COMMIT_REF!=='saudi-99-new-design')return null;
 if(configured)return previous;
 configured=true;
 const encoded=process.env.SB_PREVIEW_PUBLIC_SNAPSHOT_BR||'';
 if(!encoded||encoded.length>64000||!/^[a-zA-Z0-9+/]+={0,2}$/.test(encoded))return null;
 try{
  const raw=brotliDecompressSync(Buffer.from(encoded,'base64'),{maxOutputLength:2*1024*1024});
  const data=JSON.parse(raw.toString('utf8'));
  if(data.version!==1||!Number.isFinite(Date.parse(data.exportedAt)))return null;
  previous=data;
  return previous;
 }catch{return null;}
}
module.exports={isolatedSnapshot};
