import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {layout as m,at,canopies,covers} from "./plan.mjs";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {PLAYER} from "@upclass/shared/data/player.ts";
import {findRoute,RouteGrid} from "../../packages/client/src/logic/route.ts";
const dir="art/final/crystal-cavern/";
const hashes=JSON.parse(read(dir+"hashes.json"));
for(const [name,h] of [["selected.png",hashes.selected],[m.id+".webp",hashes.webp]])
  assert.equal(createHash("sha256").update(read(dir+name)).digest("hex"),h);
assert.deepEqual(JSON.parse(read(dir+"layout.json")),m);
const meta=JSON.parse(read(dir+"manifest.json"));
assert.deepEqual(meta.canopies,canopies);assert.deepEqual(meta.covers,covers);
assert.deepEqual(m.links.map(g=>g.to),["meadow-01","amber-root-01"]);
const w=compileCollision(m),r=PLAYER.bodyRadius,grid=new RouteGrid(w,{radius:r});
const free=(p,r)=>assert(!isBlocked(w,p.x,p.y,r),JSON.stringify(p));
function direct(a,b){
  const n=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/4);
  for(let i=0;i<=n;i++)free({x:a.x+(b.x-a.x)*i/n,y:a.y+(b.y-a.y)*i/n},r);
}
free(m.spawn,m.spawn.clearRadius);
for(const g of m.links){
  free(g,g.radius);free(g.arrive,r);direct(g.arrive,g);
  assert(m.links.every(t=>Math.hypot(t.x-g.arrive.x,t.y-g.arrive.y)>t.radius+r));
}
for(const site of m.landmarks)free(site,88);
let routes=0;
for(const start of [m.spawn,...m.links.map(g=>g.arrive)])for(const goal of [...m.landmarks,...m.links]){
  const path=findRoute(grid,start,goal);
  assert(path?.length&&Math.hypot(path.at(-1).x-goal.x,path.at(-1).y-goal.y)<50,goal.id);
  routes++;
}
for(const [i,x,y] of [[0,695,500],[1,455,287],[2,1218,292],[3,327,570],[4,1122,761]])direct(at(x,y),m.landmarks[i]);
// Test both directions around the geode, the shortcut and the outer loop.
for(const line of [
 [[638,414],[715,325],[962,311],[1061,438],[953,513],[729,503],[638,414]],
 [[176,471],[324,467],[470,571],[632,631],[836,741],[836,792]],
 [[324,467],[419,334],[639,288],[860,161],[1144,243],[1244,332],[1435,393],[1442,505],[1130,610],[1033,720],[836,741]]
])for(let i=1;i<line.length;i++)direct(at(...line[i-1]),at(...line[i]));
for(const [x,y] of [[310,165],[842,418],[1430,192],[244,657],[1340,702]])
  assert(isBlocked(w,at(x,y).x,at(x,y).y,r));
console.log(routes,"routes from spawn & 2 landings, 5 direct approaches, both rings and loops, texture and manifest OK");
