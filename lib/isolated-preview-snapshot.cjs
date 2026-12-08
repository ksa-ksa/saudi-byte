'use strict';

const {brotliDecompressSync}=require('node:zlib');
const previewProject='prj_OpZrwSqHgUWt43s3Q28lTxvNkP8i';
let previous, configured=false;

function addReviewedPosters(data){
 const encoded=process.env.SB_PREVIEW_REVIEWED_POSTERS;
 const review=data.watch?.posterReview;
 const rows=data.watch?.screeningVault?.collections;
 if(!encoded||encoded.length>4096||!review?.approved||!Array.isArray(rows))return;
 try{
  const approved=JSON.parse(encoded);
  if(!approved||typeof approved!=='object'||Array.isArray(approved))return;
  for(const work of rows){
   const key='screening:'+work.screening;
   if(!Object.hasOwn(approved,key))continue;
   const image=approved[key];
   if(image===work.image&&typeof image==='string'&&
      /^https:\/\/i\.ytimg\.com\/vi\/[A-Za-z0-9_-]{11}\/hqdefault\.jpg$/.test(image)){
    review.approved[key]=image;
   }
  }
 }catch{/* A malformed optional review never prevents the snapshot from loading. */}
}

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
  addReviewedPosters(data);
  previous=data;
  return previous;
 }catch{return null;}
}
module.exports={isolatedSnapshot};
