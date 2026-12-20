// Keep lake art, deep collision and footstep masks in the same design coordinates.
import {render,url,save,write,decode} from "../six-fields/common.mjs";
import {root} from "./roads.mjs";
const shore="M46 334 C38 177 182 94 423 65 S707 90 570 133 C446 185 709 205 812 279 Q935 377 734 392 C523 400 337 365 288 462 S600 578 721 630 C869 706 641 802 432 772 S51 715 46 526 Q24 428 46 334Z";
const pools=[[1415,646,68,32],[1360,699,74,35],[1312,758,77,36]];
const lake={shore,pools,depthInset:49};
await render(async page=>{
 const result=await page.evaluate(async ({src,lake})=>{
   const image=new Image();image.src=src;await image.decode();
   const canvas=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;return c.getContext("2d")};
   const srcWater=canvas(600,600);
   srcWater.drawImage(image,640,12,600,600,0,0,600,600);
   const tex=canvas(1200,1200);
   for(const a of [1,-1])for(const b of [1,-1]){
     tex.setTransform(a,0,0,b,a===1?0:1200,b===1?0:1200);tex.drawImage(srcWater.canvas,0,0);
   }
   const path=new Path2D(lake.shore);
   const smooth=(ctx,p,color,width)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(p)};
   const make=(p,w,h,scale,pool)=>{
     const ctx=canvas(w*scale,h*scale);
     ctx.scale(scale,scale);
     const water=ctx.createPattern(tex.canvas,"repeat");
     water.setTransform(new DOMMatrix().scale(.225,.168));
     ctx.save();ctx.clip(p);
     ctx.fillStyle=water;ctx.fillRect(0,0,w,h);
     // Thin translucent passes preserve the texture beneath the shelf.
     ctx.lineJoin="round";
     if(pool){ctx.fillStyle="#23648180";ctx.fillRect(0,0,w,h)}
     const n=pool?30:lake.depthInset;
     for(let i=68;i>0;i--){
       ctx.globalAlpha=i<9?.037:i<43?.015:.006;
       smooth(ctx,p,i<10?"#87adb7":i<25?"#398f9a":"#138dc2",n*2*i/52);
     }
     ctx.globalAlpha=1;
     const pebble=canvas(592,592);
     pebble.drawImage(image,15,643,592,592,0,0,592,592);
     const shingle=ctx.createPattern(pebble.canvas,"repeat");
     shingle.setTransform(new DOMMatrix().scale(.17));
     for(let i=16;i>=1;i--){
       ctx.globalAlpha=.03;
       smooth(ctx,p,shingle,i*n/9);
     }
     ctx.globalAlpha=1;
     if(!pool){
       const halo=canvas(600,600);
       halo.drawImage(image,639,638,600,600,0,0,600,600);
       const mask=halo.createRadialGradient(300,300,150,300,300,300);
       mask.addColorStop(0,"#fff");mask.addColorStop(1,"transparent");
       halo.globalCompositeOperation="destination-in";halo.fillStyle=mask;halo.fillRect(0,0,600,600);
       ctx.drawImage(halo.canvas,192,99,403,340);
       let state=81;const rnd=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
       for(let i=0;i<156;i++){
         const x=rnd()*w,y=rnd()*h,r=.6+rnd()*2.6;
         const g=ctx.createRadialGradient(x,y,0,x,y,r*3);
         g.addColorStop(0,"#c5f9ff");g.addColorStop(.22,"#64c8fe80");g.addColorStop(1,"transparent");
         ctx.fillStyle=g;ctx.fillRect(x-r*3,y-r*3,r*6,r*6);
       }
     }
     ctx.restore();
     // Fade the last few units of wet gravel into the bank without moving the shoreline.
     ctx.globalCompositeOperation="destination-out";
     for(let i=12;i>0;i--){
       ctx.globalAlpha=i<4?.25:.095;
       smooth(ctx,p,"#fff",i*(pool ? .94 : 1.65));
     }
     return ctx.canvas.toDataURL("image/webp",.92);
   };
   const pool=new Path2D();pool.ellipse(80,40,77,36,0,0,Math.PI*2);
   const hit=canvas(900,810);hit.lineWidth=lake.depthInset*2;
   const bank=[];
   const trace=document.createElementNS("http://www.w3.org/2000/svg","path");
   trace.setAttribute("d",lake.shore);
   for(let i=0;i<trace.getTotalLength();i+=14){
     const {x,y}=trace.getPointAtLength(i);bank.push([Math.round(x),Math.round(y)]);
   }
   const boxes=[];
   // Each row tightly follows the inside of the blue water. The light shelf stays free.
   for(let y=8;y<810;y+=8){
     let left=null;
     for(let x=0;x<=900;x+=2){
       if(hit.isPointInPath(path,x,y)&&!hit.isPointInStroke(path,x,y)){left??=x;continue}
       if(left!==null){boxes.push([(x+left)/2,y,x-left,8.4]);left=null}
     }
   }
   return {water:make(path,900,810,3,false),pool:make(pool,160,80,5,true),boxes,bank};
 },{src:url(root+"materials.png"),lake});
 write(root+"props/water.webp",decode(result.water));write(root+"props/pool.webp",decode(result.pool));
 save(root+"lake.json",{...lake,boxes:result.boxes,bank:result.bank});
});
