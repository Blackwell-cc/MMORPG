// Compose the UI overview from the runtime placements; never bake props into floor.webp.
import {root as shared,render,save,read,url,decode,write} from "../six-fields/common.mjs";
import {paths,root} from "./roads.mjs";
import {plan,bossReserve} from "./plan.mjs";
await render(async page=>{
  {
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
      // Show the conductor's static visual cue on the paper overview only.
      c.save();c.lineJoin="round";c.lineCap="round";c.beginPath();c.moveTo(5390,1080);
      for(let i=1;i<14;i++){const f=i/14;c.lineTo(5390+(6154-5390)*f,1080-125*Math.sin(f*Math.PI)+Math.sin(i*2.7)*36*Math.sin(f*Math.PI));}
      c.lineTo(6154,1080);c.strokeStyle="rgba(255,184,82,.35)";c.lineWidth=28;c.stroke();c.strokeStyle="#fff0b9";c.lineWidth=8;c.stroke();c.restore();
      const small=document.createElement("canvas");small.width=1600;small.height=900;
      const q=small.getContext("2d");q.imageSmoothingQuality="high";q.drawImage(canvas,0,0,1600,900);
      return {map:canvas.toDataURL("image/webp",.94),thumb:small.toDataURL("image/jpeg",.92)};
    },{width,height,props,sprites,data,floor:url(dir+"floor.webp")});
    write(dir+"map.webp",decode(map));
    write("previews/winterstorm-pass/overview.jpg",decode(thumb));
    save(dir+"layout.json",layout);save(dir+"boss-reserve.json",bossReserve);
    save(dir+"manifest.json",{id,width,height,tiles,sprites,shadow:{file:"../v64/prop-shadow.png"},
      groundPreview:"floor.webp",minimap:{file:"../v71/map/"+id+".webp"}});
    console.log(id,tiles.length,props.length,files.length);
  }
});
