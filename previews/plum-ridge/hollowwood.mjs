// Recompose Hollowwood from the same placements as the open room.
import {read,write,render,url,decode} from "../six-fields/common.mjs";
import {root} from "./roads.mjs";
import assert from "node:assert/strict";
for(const k of ["BELL_PINES","HOLLOWWOOD","PLUM_RIDGE"])process.env["UPCLASS_"+k]="1";
const {HOLLOWWOOD_01:map}=await import("../../packages/shared/src/data/maps.ts");
const {GROVE_SPRITES}=await import("../../packages/shared/src/data/plum-gates.ts");
const base="packages/client/public/art/hollowwood/",m=read(base+"manifest.json");
const sprites={...m.sprites,...GROVE_SPRITES};
assert(map.links.some(l=>l.to==="plum-ridge-01"));
await render(async page=>{
 await page.evaluate(()=>{
   const canvas=document.createElement("canvas");canvas.width=1920;canvas.height=1080;
   const c=canvas.getContext("2d");c.scale(.25,.25);c.imageSmoothingQuality="high";
   globalThis.ctx=c;globalThis.art={};
   globalThis.load=async uri=>{const i=new Image();i.src=uri;await i.decode();return i};
 });
 for(const t of m.tiles)await page.evaluate(async({t,src})=>{
   ctx.drawImage(await load(src),t.x,t.y,t.worldWidth,t.worldHeight);
 },{t,src:url(base+t.file)});
 for(const f of new Set([m.shadow.file,...map.props.map(p=>sprites[p.id].file)])){
   await page.evaluate(async({f,src})=>{art[f]=await load(src)},{f,src:url(base+f)});
 }
 const out=await page.evaluate(({props,sprites,shadow})=>{
   props.sort((a,b)=>a.y-b.y);
   for(const layer of ["water","shadow","deck","depth"])for(const p of props){
     const s=sprites[p.id];
     if(layer==="shadow"&&s.shadow){
       const [x,y]=s.shadow;ctx.drawImage(art[shadow],p.x-x,p.y-y,2*x,2*y);
     }
     if(layer!==s.layer)continue;
     ctx.save();ctx.translate(p.x,p.y);if(p.flip)ctx.scale(-1,1);
     ctx.drawImage(art[s.file],-s.anchor[0]*s.worldWidth/s.cell[0],-s.anchor[1]*s.worldHeight/s.cell[1],s.worldWidth,s.worldHeight);
     ctx.restore();
   }
   return ctx.canvas.toDataURL("image/webp",.94);
 },{props:map.props,sprites,shadow:m.shadow.file});
 write(root+"hollowwood-plum.webp",decode(out));
});
