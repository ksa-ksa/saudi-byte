'use strict';
// Report only the violated directive and blocked origin; never log URL paths, queries,
// referrers, source samples, request bodies, or IP addresses.
const windowMs=60000;let start=0,count=0;
const directives=new Set(['connect-src','frame-src','object-src','base-uri','frame-ancestors']);
function originOnly(v){if(typeof v!=='string'||v.length>2048)return 'unknown';if(['inline','eval','self','data','blob','about'].includes(v))return v;try{const u=new URL(v);return ['http:','https:'].includes(u.protocol)?u.origin:u.protocol}catch{return 'unknown'}}
module.exports=(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).end();}
 const type=String(req.headers['content-type']||'').split(';')[0].trim().toLowerCase();
 if(!['application/csp-report','application/reports+json','application/json'].includes(type))return res.status(415).end();
 if(Number(req.headers['content-length']||0)>16384)return res.status(413).end();
 let b=req.body;
 if(Buffer.isBuffer(b)){if(b.length>16384)return res.status(413).end();b=b.toString('utf8')}
 if(typeof b==='string'){if(Buffer.byteLength(b)>16384)return res.status(413).end();try{b=JSON.parse(b)}catch{return res.status(400).end()}}
 if(!b||typeof b!=='object')return res.status(400).end();
 const now=Date.now();if(now-start>=windowMs){start=now;count=0;}
 const reports=Array.isArray(b)?b.slice(0,5):[b];
 for(const report of reports){if(count>=30)break;const x=report?.['csp-report']||report?.body;if(!x)continue;const directive=String(x['effective-directive']||x.effectiveDirective||'');if(!directives.has(directive))continue;count++;console.info('SB_CSP_REPORT',JSON.stringify({directive,blockedOrigin:originOnly(x['blocked-uri']||x.blockedURL)}));}
 return res.status(204).end();
};
