'use strict';
// Reuse the exact embedded Lina portrait. Produce a lightweight seamless idle loop.
const fs=require('node:fs/promises'),path=require('node:path'),sharp=require('sharp');
module.exports=async function buildLinaIdle(out){
 const html=await fs.readFile(path.join(out,'ai-assistant.html'),'utf8');
 const match=html.match(/class="lina-face-wrap"[^>]*>\s*<img\s+src="data:image\/webp;base64,([A-Za-z0-9+/=]+)"/);
 if(!match)throw Error('Missing original Lina portrait');
 const N=256,F=48,C=3,src=await sharp(Buffer.from(match[1],'base64')).resize(N,N).removeAlpha().toColourspace('srgb').raw().toBuffer();
 if(src.length!==N*N*C)throw Error('Unexpected portrait pixel format');
 const frames=Buffer.alloc(N*N*C*F),pi=Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const fields=new Float32Array(N*N*4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   let i=(y*N+x)*4;
   for(let e=0;e<2;e++){
     const dx=x-(e?145:94),dy=y-(e?112:122),u=dx*.976-dy*.218,v=dx*.218+dy*.976,g=Math.exp(-2.5*((u/(e?20:19))**2+(v/10)**2));
     fields[i]+=v*g*.218;fields[i+1]+=v*g*.976;
   }
   const dx=x-129,dy=y-164,u=dx*.976-dy*.218,v=dx*.218+dy*.976,g=Math.exp(-2.5*((u/34)**2+(v/18)**2)),corner=Math.min(1,Math.abs(u)/22)*g;
   fields[i+2]=-Math.sign(u)*corner*1.2;fields[i+3]=corner*3.2;
 }
 for(let f=0;f<F;f++){
   const phase=f/F*2*pi,tilt=.008*Math.sin(phase),co=Math.cos(tilt),si=Math.sin(tilt),zoom=1.018+.003*Math.sin(phase),lift=.55*Math.sin(phase),smile=.3+.22*Math.sin(phase),blink=Math.exp(-(((f-19)/.95)**2));
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){
     const i=(y*N+x)*4,dx=(x-127.5)/zoom,dy=(y-127.5-lift)/zoom;
     const sx=clamp(127.5+dx*co+dy*si+fields[i]*blink*1.9+fields[i+2]*smile,0,N-1.001);
     const sy=clamp(127.5-dx*si+dy*co+fields[i+1]*blink*1.9+fields[i+3]*smile,0,N-1.001);
     const x0=sx|0,y0=sy|0,fx=sx-x0,fy=sy-y0,k=(y0*N+x0)*C,j=((f*N+y)*N+x)*C;
     for(let c=0;c<C;c++)frames[j+c]=Math.round((src[k+c]*(1-fx)+src[k+C+c]*fx)*(1-fy)+(src[k+N*C+c]*(1-fx)+src[k+N*C+C+c]*fx)*fy);
   }
 }
 const file=path.join(out,'assets','lina-idle-v1.gif');
 await sharp(frames,{raw:{width:N,height:N*F,channels:C,pageHeight:N}}).gif({loop:0,delay:100,colours:128,effort:5,dither:.35,keepDuplicateFrames:true}).toFile(file);
 const meta=await sharp(file,{animated:true}).metadata(),size=(await fs.stat(file)).size;
 if(meta.format!=='gif'||meta.pages<24||meta.pageHeight!==N||meta.loop!==0||size>2_000_000)throw Error('Invalid Lina idle GIF '+JSON.stringify({pages:meta.pages,size}));
 console.info('SB_LINA_GIF_OK',JSON.stringify({frames:meta.pages,bytes:size,loop:meta.loop}));
};
