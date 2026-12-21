import {render,save,url,decode,write} from "../six-fields/common.mjs";
import {root} from "./roads.mjs";
import {readFileSync} from "node:fs";
const catalog={};
await render(async page=>{
 for(const [file,names,splitY] of [["spiral",["spiral"],0],
  ["work",["crane","forge","anvil","cart"],627],
  ["camp",["banner","wagon","shield","shell"],633],
  ["land",["shelf","ridge","rock","flowers"],627],
  ["relic",["swords","cog","columns","ribs"],623]]){
   const sheet=await page.evaluate(async ({src,names,splitY})=>{
     const img=new Image();img.src=src;await img.decode();
     return names.map((key,i)=>{
       if(!key)return null;
       const c=document.createElement("canvas");
       const cut=names[0]==="crane"?552:Math.floor(img.width/2);
       const w=c.width=!splitY?img.width:(i%2?img.width-cut:cut),h=c.height=!splitY?img.height:i<2?splitY:img.height-splitY;
       const ctx=c.getContext("2d");
       ctx.drawImage(img,-(i%2)*cut,i<2?0:-splitY);
       const data=ctx.getImageData(0,0,w,h).data;

       if(names[0]==="crane"){
         for(let k=3;k<data.length;k+=4)data[k]=Math.max(0,(data[k]-202)*255/53);
         ctx.putImageData(new ImageData(data,w,h),0,0);
       }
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
 for(const key of ["flag","crystal"]){
    const src="art/final/thunder-plateau/";
    catalog[key]=JSON.parse(readFileSync(src+"props.json","utf8"))[key];
    const file=catalog[key].file;
    write(root+file,readFileSync(src+file));
 }
 console.log(Object.entries(catalog).map(([n,p])=>[n,p.cell])); save(root+"props.json",catalog);
});
