'use strict';
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const cfg=require('../vercel.json');
const out=path.resolve(__dirname,'../dist');
const mime={'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8'};
const handlers={'/api/public':require('../api/public'),'/api/lina':require('../api/lina')};
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost');
 for(const x of cfg.headers[0].headers)res.setHeader(x.key,x.value);
 if(handlers[u.pathname]){
  req.query=Object.fromEntries(u.searchParams);
  if(req.method==='POST'){let body='';for await(const chunk of req){body+=chunk;if(body.length>50000){res.writeHead(413).end();return;}}try{req.body=JSON.parse(body);}catch{}}
  res.status=code=>{res.statusCode=code;return res;};
  res.json=data=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data));};
  res.send=data=>res.end(data);
  try{await handlers[u.pathname](req,res);}catch{if(!res.headersSent)res.writeHead(500);res.end();}
  return;
 }
 try {
  const requested=path.resolve(out,'.'+(u.pathname==='/'?'/index.html':decodeURIComponent(u.pathname)));
  if(!requested.startsWith(out+path.sep))throw Error('path');
  const data=await fs.readFile(requested);
  res.setHeader('Content-Type',mime[path.extname(requested)]||'application/octet-stream');
  res.end(data);
 }catch{res.writeHead(404).end('Not found');}
});
server.listen(Number(process.env.PORT||3740),'127.0.0.1');
