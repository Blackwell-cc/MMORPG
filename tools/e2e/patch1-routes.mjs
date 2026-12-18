// G9.47. Run in its own process on the gameplay branch. No player data.
import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {root,source} from "../../previews/six-fields/common.mjs";
for(const key of ["HOLLOWWOOD","WEST_FIELDS","CARAVAN_CAMP","WINDMILL","AMBER_BRIDGE","CRYSTAL_CAVERN"])
  process.env["UPCLASS_"+key]="1";
const {MAP_ROOMS,layoutForMap}=await import("@upclass/shared/data/world.ts");
const {PLAYER}=await import("@upclass/shared/data/player.ts");
const {compileCollision,isBlocked}=await import("@upclass/shared/rules/collision.ts");
const {checkLinks,arrivalPoint}=await import("../../packages/server/src/world/links.ts");
const {RouteGrid,findRoute}=await import("../../packages/client/src/logic/route.ts");
for(let n=0;n<6;n++){
  const id=source(n).id,dir=root+id+"/",actual=layoutForMap(id);
  const layout=JSON.parse(read(dir+"layout.json"));
  assert.deepEqual({...actual,links:undefined},{...layout,links:undefined},id);
  assert.deepEqual(actual.links.map(({to,...g})=>g),layout.links.map(({to,...g})=>g));
  const manifest=JSON.parse(read(dir+"manifest.json"));
  for(const [file,dest] of [["manifest.json",id+"/manifest.json"],["map.webp","v71/map/"+id+".webp"],
    ...[manifest.groundPreview,...manifest.tiles.map(t=>t.file)].map(f=>[f,id+"/"+f])])
    assert(read(dir+file).equals(read("packages/client/public/art/"+dest)),file);
  for(const file of new Set(Object.values(manifest.sprites).map(s=>s.file.split("/").pop())))
    assert(read(root+"props/"+file).equals(read("packages/client/public/art/six-fields/"+file)),file);
}
const ids=Object.keys(MAP_ROOMS),seen=new Set(),r=PLAYER.bodyRadius;
assert.equal(ids.length,9);
let trips=0;
for(const from of ids){
  const area=layoutForMap(from);
  const collision=compileCollision(area);
  const grid=new RouteGrid(collision,{radius:r});
  const exits=area.links.filter(g=>g.to);
  assert(exits.length<=4 && exits.length>=2);
  for(const g of exits){
    assert(ids.includes(g.to) && g.to!==from);
    const back=layoutForMap(g.to).links.filter(b=>b.to===from);
    assert.equal(back.length,1);
    assert.equal(checkLinks(g,area)?.id,g.id);
    const landing=arrivalPoint(area,g.to);
    assert.deepEqual(landing,g.arrive);
    assert(!isBlocked(collision,landing.x,landing.y,r));
    assert.equal(checkLinks(landing,area),null);
    seen.add([from,g.to].sort().join("/"));
    for(const other of exits){
      if(other===g)continue;
      const path=findRoute(grid,landing,other);
      assert(path?.length && Math.hypot(path.at(-1).x-other.x,path.at(-1).y-other.y)<other.radius,from+" "+g.id+" to "+other.id);
      trips++;
    }
  }
}
assert.equal(seen.size,12);
console.log(ids.length,"maps",seen.size,"pairs",trips,"entrance-to-exit routes OK");
