'use strict';
const {productURL,quote}=require('../lib/nexus-retail.cjs');

// Public editorial inventory. Retailers and product identity are fixed server-side.
const inventory=[
  {id:'odyssey-g5',image:'https://ak-asset.jarir.com/akeneo-prod/asset/c/b/c/6/cbc60048b449d436c3930160b27769091723e87d_678061.jpg',category:'monitors',title:'Samsung Odyssey G5 27″',type:'hardware',recommended:true,featured:true,url:'https://www.jarir.com/sa-en/samsung-ls27fg502emxue-lcd-monitors-678061.html'},
  {id:'samsung-990-pro',image:'https://ak-asset.jarir.com/akeneo-prod/asset/e/3/0/1/e3015669dd327f69705829dbd185c82e211b0452_631428.jpg',category:'storage',title:'Samsung 990 Pro 1 TB with Heatsink',type:'hardware',url:'https://www.jarir.com/sa-en/samsung-990-pro-with-heatsink-other-gaming-accessories-631428.html'},
  {id:'sony-ps5',category:'consoles',title:'Sony PlayStation 5 1 TB Blu-Ray Disc',type:'hardware',recommended:true,featured:true,url:'https://www.extra.com/en-sa/electronic-games/device/playstation/ps5-console-1tb-blu-ray-disc/p/100476674'},
  {id:'sony-ps5-jarir',image:'https://ak-asset.jarir.com/akeneo-prod/asset/6/8/6/2/686263a2b5e03a9b30e564a46b4139a373ca4e6b_668744.jpg',category:'consoles',title:'Sony PlayStation 5 Slim 1 TB Blu-Ray Disc',type:'hardware',url:'https://www.jarir.com/sa-en/sony-playstation-5-slim-gaming-consoles-and-handheld-668744.html'},
  {id:'asus-tuf',image:'https://ak-asset.jarir.com/akeneo-prod/asset/8/c/2/d/8c2d08493381ae302c1c3439d91858d2b7d35d4e_682346.jpg',category:'computers',title:'ASUS TUF Gaming Laptop 16″',type:'hardware',url:'https://www.jarir.com/sa-en/asus-tuf-laptops-682346.html'},
  {id:'microsoft-365-personal',category:'software',title:'Microsoft 365 Personal E-Voucher',type:'digital',url:'https://www.jarir.com/sa-en/microsoft-office-365-software-and-security-462680.html'},
  {id:'logitech-g502',image:'https://ak-asset.jarir.com/akeneo-prod/asset/m1images/5/2/529613.jpg',category:'accessories',title:'Logitech G502 LIGHTSPEED',type:'hardware',url:'https://www.jarir.com/sa-en/logitech-g502-mouse-529613.html'}
];

let pending=null,last=null;
async function catalog(){
  if(last&&Date.now()-last.at<900000)return last.items;
  if(!pending)pending=Promise.all(inventory.map(async item=>{
    const result=await quote(productURL(item.url));
    return {...item,...result,title:result.title||item.title,image:result.image||item.image};
  })).then(items=>{
    last={items,at:Date.now()};return items;
  }).finally(()=>{pending=null});
  return pending;
}
module.exports=async(req,res)=>{
  if(process.env.SB_SMART_STORE_ENABLED!=='1'){
    res.setHeader('Cache-Control','no-store');
    return res.status(503).json({error:'store_paused'});
  }
  if(req.method!=='GET'){
    res.setHeader('Allow','GET');return res.status(405).json({error:'method'});
  }
  if(Object.keys(req.query||{}).length)return res.status(400).json({error:'query'});
  const items=await catalog();
  res.setHeader('Cache-Control','public, s-maxage=900, stale-while-revalidate=300');
  return res.json({items});
};
