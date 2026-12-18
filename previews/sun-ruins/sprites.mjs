import {render,save,read,url,decode,write} from "../six-fields/common.mjs";
import {root} from "./roads.mjs";
const catalog={};
// Reuse the neighbouring landmark art rather than approximating the return gate.
const plum=read("art/final/plum-ridge/props.json");
for(const k of ["arch","plum","roots"])catalog[k]={...plum[k],file:"../plum-ridge-01/"+plum[k].file};
await render(async page=>{
 for(const [file,names,splitY] of [["sanctuary",["sun","mosaic","mask","stag"],561],["relics",["lintel","fountain","pillar","drum"],627]]){
   const sheet=await page.evaluate(async ({src,names,splitY})=>{
     const img=new Image();img.src=src;await img.decode();
     return names.map((key,i)=>{
       const c=document.createElement("canvas");
       const w=c.width=img.width/2,h=c.height=i<2?splitY:img.height-splitY;
       const ctx=c.getContext("2d");
       ctx.drawImage(img,-(i%2)*w,i<2?0:-splitY);
       const data=ctx.getImageData(0,0,w,h).data;
       let l=w,r=0,t=h,b=0;
       for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[4*(x+y*w)+3]>32){
         l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
       }
       if(r<=l||b<=t||r===w-1||l===0||t===0||b===h-1)throw Error("Inspect sprite boundary "+key);
       const crop=document.createElement("canvas");crop.width=r-l+5;crop.height=b-t+5;
       crop.getContext("2d").drawImage(c,2-l,2-t);
       return [key,[crop.width,crop.height],crop.toDataURL("image/webp",.98)];
     });
   },{src:url(root+file+".png"),names,splitY});
   for(const [key,cell,src] of sheet){
     const file="props/"+key+".webp";write(root+file,decode(src));catalog[key]={file,cell};
   }
 }
 save(root+"props.json",catalog);
});
