import fs from "node:fs";
import {render,url,decode,write,save,read} from "../six-fields/common.mjs";
import {root,id,width,height} from "./roads.mjs";
import {geometry as g} from "../../packages/client/src/ui/atlas-geometry.ts";
const zone=g.outer.find(z=>z.id==="n-01");
let world;
await render(async page=>{
 world=await page.evaluate(async ({base,revision,zone})=>{
  async function img(src){const i=new Image();i.src=src;await i.decode();return i}
  const make=()=>{const c=document.createElement("canvas");c.width=1672;c.height=941;return c};
  const c=make(),ctx=c.getContext("2d"),patch=make(),p=patch.getContext("2d"),mask=make(),m=mask.getContext("2d");
  ctx.drawImage(await img(base),0,0,1672,941);
  p.drawImage(await img(revision),0,0,1672,941);
  m.filter="blur(5px)";m.fillStyle="#fff";m.fill(new Path2D(zone));
  p.globalCompositeOperation="destination-in";p.drawImage(mask,0,0);
  ctx.save();ctx.clip(new Path2D(zone));ctx.drawImage(patch,0,0);ctx.restore();
  return c.toDataURL("image/webp",.96);
 },{base:url("packages/client/public/art/atlas/world-v10.webp"),revision:url(root+"atlas-source.png"),zone:zone.d});
});
write(root+"world.webp",decode(world));
const wm=read("art/final/cloudwing-ridge/world-manifest.json");
wm.version=11;wm.source="world.webp";wm.file="packages/client/public/art/atlas/world-v11.webp";wm.method="V10 + Image Gen localized N-01 Dawnsteam thermal falls";
wm.regions.push({zone:"n-01",name:"หุบผาธารอรุณ",mapId:id,reference:"packages/client/public/art/v71/map/"+id+".webp",anchor:zone.anchor,boundary:zone.d});
save(root+"world-manifest.json",wm);
const m=read(root+"manifest.json"),props=read(root+"prop-sources.json");
const records=[...Object.entries(props).map(([file,source])=>({file,source})),...m.tiles.map(t=>({file:t.file,source:"floor-v3.png + floor.png"})),{file:"floor.webp",source:"floor-v3.png + floor.png"},{file:"map.webp",source:"layout.json"},{file:"world.webp",source:"atlas-source.png"}];
save(root+"sources.json",{license:"UPCLASS Online original project artwork",source:"Dawnsteam Gorge V3 refinement based on approved V2 concept; original Image Gen thermal props, rocky forests and floor details with reused alpine materials",files:records.map(r=>({...r,license:"UPCLASS Online original project artwork"}))});
