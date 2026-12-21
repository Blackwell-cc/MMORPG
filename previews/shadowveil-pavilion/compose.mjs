// Compose the UI overview from the runtime placements; never bake props into floor.webp.
import {root as shared,render,save,read,url,decode,write} from "../six-fields/common.mjs";
import {paths,root} from "./roads.mjs";
import {plan} from "./plan.mjs";
await render(async page=>{
  {
    // Sample the opaque cliff silhouette in short horizontal runs; leave the concavity walkable.
    const contours={};
    for(const name of ["shadow-ledge","ridge","ridge-shadow","mesa","mesa-shadow"]){
      contours[name]=await page.evaluate(async src=>{
        const img=new Image();img.src=src;await img.decode();
        const c=document.createElement("canvas"),h=c.height=150,w=c.width=Math.round(h*img.width/img.height);
        const ctx=c.getContext("2d");ctx.drawImage(img,0,0,w,h);
        const pixels=ctx.getImageData(0,0,w,h).data,boxes=[];
        for(let y=8;y<h;y+=5){
          let a=-1;
          for(let x=0;x<=w;x++){
            if(x<w&&pixels[(y*w+x)*4+3]>195){if(a<0)a=x;continue}
            if(a>=0&&x-a>=7)boxes.push([((x+a)/2-w/2)/h,y/h-1,(x-a-3)/h,5.2/h]);
            a=-1;
          }
        }
        return boxes;
      },url(root+"props/"+name+".webp"));
    }
    save(root+"cliffs.json",contours);
    const {layout,sprites}=plan(),{id,width,height,props}=layout;
    const keep=await page.evaluate(({paths,props,width,height})=>{
      const c=document.createElement("canvas").getContext("2d");
      const lines=paths.map(s=>new Path2D(s));c.lineCap="round";
      return props.map(p=>(!p.id.startsWith("detail-")&&!/^(fir|pine|plum)-/.test(p.id))||(!lines.some((path,i)=>{
        c.lineWidth=/^(fir|pine|plum)-/.test(p.id)?50:i?14:28;
        return c.isPointInStroke(path,p.x*1672/width,p.y*941/height-5);
      })));
    },{paths,width,height,props});
    for(let i=props.length-1;i>=0;i--)if(!keep[i])props.splice(i,1);
    for(const name of Object.keys(sprites))if(!props.some(p=>p.id===name)){delete sprites[name];delete layout.defs[name]}
    const dir=root,tiles=read(dir+"tiles.json");
    const files=[...new Set(Object.values(sprites).map(s=>s.file))];
    const data=Object.fromEntries(files.map(f=>[f,url(f.startsWith("../six-fields/")?shared+"props/"+f.split("/").pop():f.startsWith("../")?"packages/client/public/art/"+f.slice(3):root+f)]));
    const {map,thumb}=await page.evaluate(async ({width,height,props,sprites,data,floor})=>{
      const canvas=document.createElement("canvas");canvas.width=1920;canvas.height=1080;
      const c=canvas.getContext("2d");
      const image=async src=>{const i=new Image();i.src=src;await i.decode();return i};
      const decoded={};
      await Promise.all(Object.keys(data).map(async f=>{decoded[f]=await image(data[f])}));
      c.drawImage(await image(floor),0,0);c.scale(1920/width,1080/height);
      for(const layer of ["water","deck","depth"]){
        const objects=props.filter(p=>sprites[p.id].layer===layer).sort((a,b)=>a.y-b.y);
        for(const p of objects){
          const s=sprites[p.id],k=s.worldHeight/s.cell[1];
          c.save();c.translate(p.x,p.y);if(p.flip)c.scale(-1,1);
          if(s.shadow){
            c.save();c.scale(...s.shadow);
            const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,"#05100bc9");g.addColorStop(1,"#05100b00");
            c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
          }
          c.drawImage(decoded[s.file],-s.anchor[0]*k,-s.anchor[1]*k,s.worldWidth,s.worldHeight);
          c.restore();
        }
      }
      const small=document.createElement("canvas");small.width=1600;small.height=900;
      const q=small.getContext("2d");q.imageSmoothingQuality="high";q.drawImage(canvas,0,0,1600,900);
      return {map:canvas.toDataURL("image/webp",.94),thumb:small.toDataURL("image/jpeg",.92)};
    },{width,height,props,sprites,data,floor:url(dir+"floor.webp")});
    write(dir+"map.webp",decode(map));
    write("previews/shadowveil-pavilion/overview.jpg",decode(thumb));
    save(dir+"layout.json",layout);
    save(dir+"manifest.json",{id,width,height,tiles,sprites,shadow:{file:"../v64/prop-shadow.png"},
      groundPreview:"floor.webp",minimap:{file:"../v71/map/"+id+".webp"}});
    console.log(id,tiles.length,props.length,files.length);
  }
});
