
const {library}=require('../lib/rc1-public.cjs');
module.exports=async(req,res)=>{
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).end()}
 const q=req.query||{};
 if(Object.entries(q).some(([k,v])=>!['genre','term','start'].includes(k)||typeof v!=='string'))return res.status(400).json({error:'query'});
 try{
  const result=await library(q);
  if(result.status===400)return res.status(400).json({error:'query'});
  res.setHeader('Cache-Control',q.term?'private, no-store':'public, s-maxage=300');
  return res.status(200).json(result)
 }catch{return res.status(503).json({error:'unavailable'})}
};