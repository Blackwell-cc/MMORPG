import fs from "node:fs";import assert from "node:assert/strict";
import{render,url}from "../six-fields/common.mjs";
import{geometry as g}from "../../packages/client/src/ui/atlas-geometry.ts";
const root="art/final/world-atlas-match/",dst="packages/client/public/art/atlas/world-v2.webp";
const maps=[
['c','หมู่บ้านนักผจญภัย','town-01',819,482],
['ne','ทุ่งใบอ่อน','meadow-01',831,347],
['n','ป่าโพรงไม้','hollowwood-01',620,357],
['nw','บันไดป่า','forest-stairs-01',596,472],
['w','หอคอย','watchtower-01',599,578],
['sw','ค่ายกระโจม','caravan-camp-01',810,610],
['s','กังหันกลางผา','windmill-bluff-01',1033,580],
['se','ป่ารากอำพัน','amber-root-01',1045,479],
['e','ถ้ำผลึก','crystal-cavern-01',1042,356],
['n-05','หุบสนระฆังเก่า','bell-pines-01',910,228],
['n-04','เนินเหมยชายสน','plum-ridge-01',710,175],
['w-02','ซากนครสุริยศิลา','sun-ruins-01',456,239],
['w-01','ป่าพฤกษาบรรพกาล','wildwood-01',174,275],
['w-05','ทุ่งกระดิ่งเกสร','pollen-bells-01',402,500],
['w-03','เนินรวงลม','wind-rise-01',374,367],
['w-07','แอ่งจันทร์สะท้อน','moon-mirror-01',393,594],
['s-02','ที่ราบอัสนีบาต','thunder-plateau-01',551,681],
['s-03','เหมืองเกลียวเหล็ก','ironwhorl-quarry-01',822,708],
['s-04','สุสานเรือวิญญาณ','spirit-wreck-01',1084,675]
];
await render(async page=>{
const buffer=await page.evaluate(async src=>{
const i=new Image();i.src=src;await i.decode();
const c=document.createElement("canvas");c.width=1672;c.height=941;
c.getContext("2d").drawImage(i,0,0,1672,941);
return c.toDataURL("image/webp",.96).split(",")[1];
},url(root+"world-v2.png"));
const bytes=Buffer.from(buffer,"base64");
fs.writeFileSync(root+"world-v2.webp",bytes);fs.writeFileSync(dst,bytes);
});
const names=new Set(),manifest={version:2,artStatus:"owner-approved",worldSize:[1672,941],
source:"world-v2.png",method:"Image Gen using original atlas, fixed geometry and the approved nineteen field pictures",
license:"UPCLASS Online original project artwork",
geometry:"packages/client/src/ui/atlas-geometry.ts",file:dst,
pending:{zone:"e-05",status:"concept-options-only",theme:null},
regions:maps.map(([zone,name,mapId,x,y])=>{
const d=g.zones[zone]??g.outer.find(o=>o.id===zone).d;assert(!names.has(zone));names.add(zone);
const reference="packages/client/public/art/v71/map/"+mapId+".webp";assert(fs.existsSync(reference));
return{zone,name,mapId,reference,anchor:[x,y],boundary:d};
})};
assert.equal(manifest.regions.length,19);
fs.writeFileSync(root+"manifest.json",JSON.stringify(manifest,null,2)+"\n");
console.log("Published",manifest.regions.length,"region references; original geometry retained.");
