'use strict';

const retailers={
  'www.jarir.com':{name:'Jarir',path:/^\/sa-(?:ar|en)\/[^/]+-\d+\.html$/i},
  'www.extra.com':{name:'eXtra',path:/^\/(?:ar|en)-sa\/(?:[^/]+\/){1,8}p\/\d{6,12}$/i},
};
const cap=4*1024*1024;
const redirects=new Set([301,302,303,307,308]);

function productURL(input){
  if(typeof input!=='string'||input.length>1200)throw Error('product_url');
  const url=new URL(input.trim());
  const store=Object.hasOwn(retailers,url.hostname)?retailers[url.hostname]:null;
  if(url.protocol!=='https:'||url.port||url.username||url.password||!store?.path.test(url.pathname))throw Error('product_url');
  url.search=url.hash='';
  return {url,store};
}
function canonical(value,origin){
  try{
    const url=new URL(value,origin);
    return url.origin+decodeURIComponent(url.pathname);
  }catch{return '';}
}
const code=value=>typeof value==='string'?value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,64):'';
function readProduct(html,selected){
  const expected=canonical(selected.href);
  for(const block of html.matchAll(/<script\b[^>]*\btype\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)){
    try{
      if(block[1].length>180000)continue;
      const queue=[JSON.parse(block[1])];
      for(let i=0;i<queue.length&&i<500;i++){
        const row=queue[i];
        if(!row||typeof row!=='object')continue;
        if(Array.isArray(row)){queue.push(...row.slice(0,80));continue;}
        if(![row['@type']].flat().includes('Product')){
          queue.push(row['@graph'],row.hasVariant, row.mainEntity);continue;
        }
        const offers=[row.offers].flat();
        const candidates=offers.filter(offer=>offer&&offer.priceCurrency==='SAR'&&typeof offer.price!=='boolean'
          && /^(?:\d+)(?:\.\d{1,2})?$/.test(String(offer.price))&&Number(offer.price)>0
          && canonical(offer.url||row.url,selected.origin)===expected
          && (!row.url||canonical(row.url,selected.origin)===expected));
        if(candidates.length!==1||typeof row.name!=='string')continue;
        const offer=candidates[0];
        return {
          title:row.name.trim().slice(0,150),price:Number(offer.price),currency:'SAR',
          stock:typeof offer.availability==='string'&&offer.availability.endsWith('/InStock')?'in_stock':
            typeof offer.availability==='string'&&offer.availability.endsWith('/OutOfStock')?'out_of_stock':'unknown',
          mpn:code(row.mpn),gtin:code(row.gtin14||row.gtin13||row.gtin12||row.gtin8||row.gtin),
        };
      }
    }catch{}
  }
  return null;
}
async function quote({url,store}){
  const result={url:url.href,retailer:store.name};
  try{
    const options={headers:{Accept:'text/html','User-Agent':'SaudiByteNexus/1.0'},redirect:'manual',signal:AbortSignal.timeout(8500)};
    let response=await fetch(url,options);
    if(redirects.has(response.status)){
      const location=response.headers.get('location');
      await response.body?.cancel();
      if(!location)throw Error('retailer_unavailable');
      const next=productURL(new URL(location,url).href).url;
      const itemId=path=>path.match(/(\d+)(?:\.html)?$/)?.[1];
      if(next.origin!==url.origin||itemId(next.pathname)!==itemId(url.pathname)||next.href===url.href)throw Error('retailer_unavailable');
      url=next;
      response=await fetch(url,options);
    }
    if(!response.ok||!response.body||!response.headers.get('content-type')?.includes('text/html')){
      if(process.env.VERCEL_ENV==='preview')console.warn('SB_RETAIL',store.name,response.status);
      await response.body?.cancel();
      throw Error('retailer_unavailable');
    }
    let size=0;
    const chunks=[];
    for await(const chunk of response.body){
      size+=chunk.byteLength;
      if(size>cap)throw Error('page_limit');
      chunks.push(chunk);
    }
    const data=readProduct(Buffer.concat(chunks).toString('utf8'),url);
    return data?{...result,url:url.href,...data,checkedAt:new Date().toISOString()}:{...result,error:'no_price'};
  }catch{return {...result,error:'retailer_unavailable'};}
}
async function compareProducts(links){
  if(!Array.isArray(links)||links.length!==2)throw Error('product_url');
  const products=links.map(productURL);
  if(products[0].store===products[1].store)throw Error('different_retailers');
  const offers=await Promise.all(products.map(quote));
  const [a,b]=offers;
  const matches=Boolean(!a.error&&!b.error&&(a.gtin&&b.gtin?a.gtin===b.gtin:a.mpn&&b.mpn&&a.mpn===b.mpn));
  return {offers,matches};
}
module.exports={compareProducts,productURL,readProduct};
