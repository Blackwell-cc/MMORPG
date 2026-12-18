import {render,save,url,decode,write} from "../six-fields/common.mjs";
import {root} from "./roads.mjs";
await render(async page=>{
 const sheet=await page.evaluate(async src=>{
   const img=new Image();img.src=src;await img.decode();
   const c=document.createElement("canvas");c.width=img.width/2;c.height=img.height/2;
   const ctx=c.getContext("2d",{willReadFrequently:true});
   return ["bell","lodge","pool","stone"].map((key,i)=>{
     const w=c.width,h=c.height;
     ctx.clearRect(0,0,w,h);
     ctx.drawImage(img,-(i%2)*w,-Math.floor(i/2)*h);
     const data=ctx.getImageData(0,0,w,h).data;
     let l=w,r=0,t=h,b=0;
     for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[4*(x+y*w)+3]>16){
       l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
     }
     if(l<2||r>w-3||t<2||b>h-3)throw Error("Check cut line "+key);
     const crop=document.createElement("canvas");crop.width=r-l+5;crop.height=b-t+5;
     crop.getContext("2d").drawImage(c,2-l,2-t);
     return [key,[crop.width,crop.height],crop.toDataURL("image/webp",.98)];
   });
 },url(root+"sheet.png"));
 const catalog={towers:{file:"../v64/gates/south.webp",cell:[887,887],anchor:[444,805]}};
 for(const [key,cell,src] of sheet){
   const file="props/"+key+".webp";write(root+file,decode(src));catalog[key]={file,cell};
 }
 save(root+"props.json",catalog);
});
