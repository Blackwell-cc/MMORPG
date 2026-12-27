import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {root,id,width,height} from "../shadowveil-pavilion/roads.mjs";
import {render,read,save,url,decode,write} from "../six-fields/common.mjs";
const layout=read(root+"layout.json"),manifest=read(root+"manifest.json");
assert.deepEqual([manifest.width,manifest.height],[width,height]);
const sprites=manifest.sprites,files=[...new Set(Object.values(sprites).map(s=>s.file))];
const data=Object.fromEntries(files.map(f=>[f,url(f.startsWith("../")?"packages/client/public/art/"+f.slice(3):root+f)]));
await render(async page=>{
  const result=await page.evaluate(async ({width,height,props,sprites,data,floor})=>{
    const load=async src=>{const i=new Image();i.src=src;await i.decode();return i;};
    const canvas=document.createElement("canvas");canvas.width=1920;canvas.height=1080;
    const c=canvas.getContext("2d");c.drawImage(await load(floor),0,0);c.scale(1920/width,1080/height);
    const art=Object.fromEntries(await Promise.all(Object.entries(data).map(async([k,v])=>[k,await load(v)])));
    for(const layer of ["water","deck","depth"])for(const p of props.filter(p=>sprites[p.id].layer===layer).sort((a,b)=>a.y-b.y)){
      const s=sprites[p.id],k=s.worldHeight/s.cell[1];
      c.save();c.translate(p.x,p.y);if(p.flip)c.scale(-1,1);
      if(s.shadow){
        c.save();c.scale(...s.shadow);
        const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,"#05100bc9");g.addColorStop(1,"#05100b00");
        c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
      }
      c.drawImage(art[s.file],-s.anchor[0]*k,-s.anchor[1]*k,s.worldWidth,s.worldHeight);c.restore();
    }
    const thumb=document.createElement("canvas");thumb.width=1600;thumb.height=900;
    const q=thumb.getContext("2d");q.imageSmoothingQuality="high";q.drawImage(canvas,0,0,1600,900);
    return {map:canvas.toDataURL("image/webp",.94),thumb:thumb.toDataURL("image/jpeg",.93)};
  },{width,height,props:layout.props,sprites,data,floor:url(root+"floor.webp")});
  write(root+"map.webp",decode(result.map));
  write("previews/shadowveil-ground-detail/overview.jpg",decode(result.thumb));
  write("previews/shadowveil-pavilion/overview.jpg",decode(result.thumb));
});
const dst="packages/client/public/art/";
for(const file of [manifest.groundPreview,...manifest.tiles.map(t=>t.file)])write(dst+id+"/"+file,readFileSync(root+file));
const map=readFileSync(root+"map.webp");
write(dst+"v71/map/"+id+".webp",map);
const registry=dst+"v71/map/manifest.json",ui=read(registry);
ui.maps[id]={...ui.maps[id],bytes:map.length,source:"G9.108 · generated ground materials, original layout"};
save(registry,ui);
const provenance=read(root+"sources.json");
for(const entry of provenance.files)if(entry.file==="floor.webp"||entry.file.startsWith("ground/"))entry.source="floor-detail.png";
provenance.source="Approved Shadowveil Pavilion; original separated props and Image Gen detailed ground surface (G9.108)";
provenance.groundDetail={source:"floor-detail.png",method:"four generated materials, seamless overlap, world-aligned compositing and existing path geometry",license:"UPCLASS Online original project artwork"};
save(root+"sources.json",provenance);
console.log("Published terrain and local map preview only; prop positions and map geometry unchanged");
