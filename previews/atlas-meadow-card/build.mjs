// node --import tsx previews/atlas-meadow-card/build.mjs from the project root
import fs from 'node:fs';
import {execFileSync} from "node:child_process";
import {FIELD_MONSTER_TYPE_IDS, MONSTER_TYPES} from "../../packages/shared/src/data/slime.ts";
import {ITEM_TYPES} from "../../packages/shared/src/data/items.ts";
import {pickItemIcon} from "../../packages/client/src/art/ui/item-art.ts";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
const dir=fileURLToPath(new URL(".",import.meta.url));
const art="packages/client/public/art/";
const read=path=>fs.readFileSync(path);
const source=path=>execFileSync("git",["show","a009faa7212265bcd832c7d8da4ccea4c107e5b7:"+path],{maxBuffer:3000000});
const url=(b,t="image/png")=>"data:"+t+";base64,"+b.toString("base64");
const image=path=>url(read(art+path));
const geo=JSON.parse(source("packages/client/src/ui/atlas-geometry.ts").toString().split("export const geometry = ")[1].split(" as const;")[0]);
const icons={};
const beasts=FIELD_MONSTER_TYPE_IDS.map(type=>{
 const {name,element,level,drops,codexKey}=MONSTER_TYPES[type];
 const tile=["slime.leaf","puffcap.sleepy","bun.sprout","crab.pebble","beetle.acorn","goblin.rookie"].indexOf(type);
 assert(tile>=0,name+" sprite");
 const symbol=url(read("data/Monster/meadow-levels/elements/"+element+".svg"),"image/svg+xml");
 return {name,level,element,symbol,tile,items:drops.map(({itemTypeId:id,min,max,chance,pool})=>{
  const icon=pickItemIcon(id,48);
  assert.equal(icon.kind,"art",id);
  icons[id]??=icon.url.startsWith("data:")?icon.url:image(icon.url.replace(/^\/art\//,""));
  return {id,name:ITEM_TYPES[id].name,min,max,chance,pool};
 })};
});
assert.equal(beasts.length,6);assert.equal(beasts.flatMap(m=>m.items).length,42);
const refs={geo,icons,beasts,compass:image("v71/map/compass.png"),lock:image("v71/map/lock.png"),
 terrain:url(source(art+"atlas/patch1.webp"),"image/webp")};
const replacements={data:JSON.stringify(refs),css:read(dir+"style.css").toString(),script:read(dir+"card.js").toString(),
  font:url(read(art+"v62/fonts/Prompt-SemiBold.ttf"),"font/ttf"),
  meadow:url(read(art+"v71/map/meadow-01.webp"),"image/webp"),
  portraits:image("youngleaf/concepts.png")};
const html=read(dir+"template.html").toString().replace(/@@(\w+)@@/g,(_,k)=>replacements[k]);
fs.writeFileSync(dir+"index.html",html);
console.log("Built",beasts.map(m=>m.name).join(", "),Object.keys(icons).length,"distinct item images");
