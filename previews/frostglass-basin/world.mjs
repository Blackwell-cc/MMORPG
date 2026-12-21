import fs from "node:fs";import{render,url}from"../six-fields/common.mjs";import{geometry as g}from"../../packages/client/src/ui/atlas-geometry.ts";
const root="art/final/frostglass-basin/";
await render(async page=>{
 const data=await page.evaluate(async src=>{const i=new Image();i.src=src;await i.decode();const c=document.createElement("canvas");c.width=1672;c.height=941;c.getContext("2d").drawImage(i,0,0);return c.toDataURL("image/webp",.96).split(",")[1]},url("art/final/e05-frost-concept/world-proposal.png"));
 const bytes=Buffer.from(data,"base64");
 fs.writeFileSync(root+"world.webp",bytes);fs.writeFileSync("packages/client/public/art/atlas/world-v3.webp",bytes);
});
const m=JSON.parse(fs.readFileSync("art/final/world-atlas-match/manifest.json","utf8"));m.version=3;m.source="world.webp";m.file="packages/client/public/art/atlas/world-v3.webp";m.pending={};m.regions.push({zone:"e-05",name:"แอ่งเกลือเหมันต์",mapId:"frostglass-basin-01",reference:"packages/client/public/art/v71/map/frostglass-basin-01.webp",anchor:[1240,565],boundary:g.outer.find(o=>o.id==="e-05").d});fs.writeFileSync(root+"world-manifest.json",JSON.stringify(m,null,2)+"\n");console.log("World atlas has",m.regions.length,"approved map references");
