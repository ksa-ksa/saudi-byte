'use strict';

const retailers={
  'www.jarir.com':{name:'Jarir',path:/^\/sa-(?:ar|en)\/[^/]+-\d+\.html$/i},
  'www.extra.com':{name:'eXtra',path:/^\/(?:ar|en)-sa\/(?:[^/]+\/){1,8}p\/\d{6,12}$/i},
};
const cap=4*1024*1024;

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
function productImage(value,origin){
  try{
    const url=new URL(typeof value==='string'?value:value?.url,origin);
    const host=url.hostname;
    return url.protocol==='https:'&&!url.username&&!url.password&&!url.port&&
      /(?:^|\.)(jarir\.com|extra\.com)$/.test(host)&&/\.(?:jpg|jpeg|webp|png)(?:$|\/)/i.test(url.pathname)?url.href:undefined;
  }catch{return undefined;}
}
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
        const image=productImage([row.image].flat()[0],selected.origin);
        return {
          title:row.name.trim().slice(0,150),price:Number(offer.price),currency:'SAR',
          ...(image?{image}:{}),
          stock:typeof offer.availability==='string'&&offer.availability.endsWith('/InStock')?'in_stock':
            typeof offer.availability==='string'&&offer.availability.endsWith('/OutOfStock')?'out_of_stock':'unknown',
          mpn:code(row.mpn),gtin:code(row.gtin14||row.gtin13||row.gtin12||row.gtin8||row.gtin),
        };
      }
    }catch{}
  }
  return null;
}
function sameProduct(a,b){
  return Boolean(a&&b&&!a.error&&!b.error&&(a.gtin&&b.gtin?a.gtin===b.gtin:a.mpn&&a.mpn===b.mpn));
}
module.exports={productURL,readProduct,sameProduct,retailPageLimit:cap};
