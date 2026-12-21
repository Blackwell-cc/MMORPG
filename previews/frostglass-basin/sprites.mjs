import {render,save,url,decode,write} from "../six-fields/common.mjs";
import {root} from "./roads.mjs";
const catalog={};
await render(async page=>{
 for(const [file,names,splitY] of [["bell",["bell"],0],
  ["works",["cistern","pan","crystal","anchor"],627],
  ["ground",["mesa","ridge","rock","ice"],627],
  ["details",["cart","reeds","jars","rake"],627],
  ["plants",["flowers","coral","grass","shell"],627]]){
   const sheet=await page.evaluate(async ({src,names,splitY})=>{
     const img=new Image();img.src=src;await img.decode();
     return names.map((key,i)=>{
       if(!key)return null;
       const c=document.createElement("canvas");
       const cut=Math.floor(img.width/2);
       const w=c.width=!splitY?img.width:(i%2?img.width-cut:cut),h=c.height=!splitY?img.height:i<2?splitY:img.height-splitY;
       const ctx=c.getContext("2d");
       ctx.drawImage(img,-(i%2)*cut,i<2?0:-splitY);
       const data=ctx.getImageData(0,0,w,h).data;


       let l=w,r=0,t=h,b=0;
       for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[4*(x+y*w)+3]>58){
         l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
       }
       if(r<=l||b<=t||(splitY&&(r===w-1||l===0||t===0||b===h-1)))throw Error("Inspect sprite boundary "+key+[w,h,l,t,r,b]);
       const crop=document.createElement("canvas");crop.width=r-l+5;crop.height=b-t+5;
       crop.getContext("2d").drawImage(c,2-l,2-t);
       return [key,[crop.width,crop.height],crop.toDataURL("image/webp",.98)];
     });
   },{src:url(root+file+".png"),names,splitY});
   for(const [key,cell,src] of sheet.filter(Boolean)){
     const file="props/"+key+".webp";write(root+file,decode(src));catalog[key]={file,cell};
   }
 }
 for(const key of ["lamp","bones"]){
 const {readFileSync}=await import("node:fs"),src="art/final/spirit-wreck/",p=JSON.parse(readFileSync(src+"props.json","utf8"))[key];
 catalog[key]=p;write(root+p.file,readFileSync(src+p.file));
 }
 console.log(Object.entries(catalog).map(([n,p])=>[n,p.cell])); save(root+"props.json",catalog);
});
