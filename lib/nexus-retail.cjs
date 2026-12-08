'use strict';

const {productURL,readProduct,sameProduct,retailPageLimit}=require('./nexus-retail-product.cjs');
const redirects=new Set([301,302,303,307,308]);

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
      if(size>retailPageLimit)throw Error('page_limit');
      chunks.push(chunk);
    }
    const data=readProduct(Buffer.concat(chunks).toString('utf8'),url);
    return data?{...result,url:url.href,...data,checkedAt:new Date().toISOString()}:{...result,error:'no_price'};
  }catch{return {...result,error:'retailer_unavailable'};}
}
async function compareProducts(links,localJarir=false){
  if(!Array.isArray(links)||links.length!==2)throw Error('product_url');
  const products=links.map(productURL);
  if(products[0].store===products[1].store)throw Error('different_retailers');
  const offers=await Promise.all(products.map(product=>localJarir&&product.store.name==='Jarir'
    ? {url:product.url.href,retailer:product.store.name,error:'local_snapshot'} : quote(product)));
  return {offers,matches:sameProduct(...offers)};
}
module.exports={compareProducts,productURL,readProduct,quote};
