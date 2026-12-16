// Compose the UI overview from the runtime placements; never bake props into floor.webp.
import {root,render,save,read,url,decode,write} from "./common.mjs";
import {paths} from "./roads.mjs";
import {plan} from "./plan.mjs";
await render(async page=>{
  for(let n=0;n<6;n++){
    const {layout,sprites}=plan(n),{id,width,height,props}=layout;
    const keep=await page.evaluate(({paths,props,width,height})=>{
      const c=document.createElement("canvas").getContext("2d");
      const lines=paths.map(s=>new Path2D(s));c.lineCap="round";
      return props.map(p=>!p.id.startsWith("detail-")||!lines.some((path,i)=>{
        c.lineWidth=i?22:43;
        return c.isPointInStroke(path,p.x*1672/width,p.y*941/height-5);
      }));
    },{paths:paths[n],width,height,props});
    for(let i=props.length-1;i>=0;i--)if(!keep[i])props.splice(i,1);
    for(const name of Object.keys(sprites))if(!props.some(p=>p.id===name)){delete sprites[name];delete layout.defs[name]}
    const dir=root+id+"/",tiles=read(dir+"tiles.json");
    const files=[...new Set(Object.values(sprites).map(s=>s.file))];
    const data=Object.fromEntries(files.map(f=>[f,url(root+"props/"+f.split("/").pop())]));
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
      const small=document.createElement("canvas");small.width=800;small.height=450;
      const q=small.getContext("2d");q.imageSmoothingQuality="high";q.drawImage(canvas,0,0,800,450);
      return {map:canvas.toDataURL("image/webp",.94),thumb:small.toDataURL("image/jpeg",.92)};
    },{width,height,props,sprites,data,floor:url(dir+"floor.webp")});
    write(dir+"map.webp",decode(map));
    write("previews/six-fields/"+id+".jpg",decode(thumb));
    save(dir+"layout.json",layout);
    save(dir+"manifest.json",{id,width,height,tiles,sprites,shadow:{file:"../v64/prop-shadow.png"},
      groundPreview:"floor.webp",minimap:{file:"../v71/map/"+id+".webp"}});
    console.log(id,tiles.length,props.length,files.length);
  }
});
