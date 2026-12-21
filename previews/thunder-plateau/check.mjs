import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {read} from "../six-fields/common.mjs";
import {root,id,width,height} from "./roads.mjs";
import {THUNDER_BASE} from "../../packages/shared/src/data/thunder-plateau.generated.ts";
const src=read(root+"layout.json"),m=read(root+"manifest.json"),dst="packages/client/public/art/";
assert.deepEqual(THUNDER_BASE,src);
assert.equal(m.id,id);
const provenance=read(root+"sources.json");
for(const file of [m.groundPreview,"map.webp",...m.tiles.map(t=>t.file),...Object.values(m.sprites).map(s=>s.file)]){
 const record=provenance.files.find(p=>p.file===file);
 assert(record?.license && record.technical_checks_passed && readFileSync(root+record.source).length,file);
}
assert.equal(Object.keys(m.sprites).length,Object.keys(src.defs).length);
assert.equal(new Set(Object.values(m.sprites).map(s=>s.file)).size,17);
assert.deepEqual(Object.keys(src.defs).sort(),Object.keys(m.sprites).sort());
assert.equal(m.tiles.length,Math.ceil(width/960)*Math.ceil(height/720));
for(let y=0;y<height;y+=720)for(let x=0;x<width;x+=960){
 const tile=m.tiles.find(t=>t.x===x&&t.y===y);
 assert(tile);
 assert.deepEqual([tile.worldWidth,tile.worldHeight],[Math.min(960,width-x),Math.min(720,height-y)]);
}
const check=(from,to)=>assert(readFileSync(from).equals(readFileSync(to)),to);
const files=new Set(["manifest.json",m.groundPreview,...m.tiles.map(t=>t.file),...Object.values(m.sprites).map(s=>s.file)]);
for(const f of files)check(f.startsWith("../six-fields/")?"art/final/six-fields/props/"+f.split("/").pop():f.startsWith("../plum-ridge-01/")?"art/final/plum-ridge/props/"+f.split("/").pop():root+f,resolve(dst,id,f));
check(root+"map.webp",dst+"v71/map/"+id+".webp");
console.log("Verified",files.size,"runtime files, map picture and typed layout");
