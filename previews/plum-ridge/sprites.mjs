import {render,save,url,decode,write} from "../six-fields/common.mjs";
import {root} from "./roads.mjs";
await render(async page=>{
 const catalog={};
 for(const [file,names] of [["grove",["wish","roots","plum","arch"]],["hamlet",["house","well","dryer","pool"]]]){
 const sheet=await page.evaluate(async ({src,names})=>{
   const img=new Image();img.src=src;await img.decode();
   const c=document.createElement("canvas");c.width=img.width/2;c.height=img.height/2;
   const ctx=c.getContext("2d",{willReadFrequently:true});
   return names.map((key,i)=>{
     const split=names[0]==="wish"?(i<2?632:601):Math.floor(img.width/2);
     const left=i%2?split:0;
     const w=c.width=(i%2?img.width:split)-left,h=c.height;
     ctx.clearRect(0,0,w,h);
     ctx.drawImage(img,-left,-Math.floor(i/2)*h);
     const data=ctx.getImageData(0,0,w,h).data;
     let l=w,r=0,t=h,b=0;
     for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(data[4*(x+y*w)+3]>16){
       l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
     }
     console.log(key,l,r,t,b);if(r<=l||b<=t)throw Error(key);
     const crop=document.createElement("canvas");crop.width=r-l+5;crop.height=b-t+5;
     crop.getContext("2d").drawImage(c,2-l,2-t);
     return [key,[crop.width,crop.height],crop.toDataURL("image/webp",.98)];
   });
 },{src:url(root+file+".png"),names});
 for(const [key,cell,src] of sheet){
   const file="props/"+key+".webp";write(root+file,decode(src));catalog[key]={file,cell};
 }
 }
 save(root+"props.json",catalog);
});
