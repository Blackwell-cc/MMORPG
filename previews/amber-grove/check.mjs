import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {layout as m,at,canopies,covers} from "./plan.mjs";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {PLAYER} from "@upclass/shared/data/player.ts";
import {findRoute,RouteGrid} from "../../packages/client/src/logic/route.ts";
const dir="art/final/amber-grove/";
const hashes=JSON.parse(read(dir+"hashes.json"));
for(const [name,h] of [["selected.png",hashes.selected],[m.id+".webp",hashes.webp]])
  assert.equal(createHash("sha256").update(read(dir+name)).digest("hex"),h);
assert.deepEqual(JSON.parse(read(dir+"layout.json")),m);
const meta=JSON.parse(read(dir+"manifest.json"));
assert.deepEqual(meta.canopies,canopies);assert.deepEqual(meta.covers,covers);
assert.deepEqual(m.links.map(g=>g.to),["windmill-bluff-01","town-01",null]);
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
for(const site of m.landmarks)free(site,site.id==="spring"?42:88);
let routes=0;
for(const start of [m.spawn,...m.links.map(g=>g.arrive)])for(const goal of [...m.landmarks,...m.links]){
  const path=findRoute(grid,start,goal);
  assert(path?.length&&Math.hypot(path.at(-1).x-goal.x,path.at(-1).y-goal.y)<50,goal.id);
  routes++;
}
for(const [i,x,y] of [[0,841,606],[1,387,290],[2,1241,307],[3,1377,533],[4,1253,604],[5,354,786]])direct(at(x,y),m.landmarks[i]);
// Verify a complete walk around the tree and the main paths to all exits.
for(const line of [
 [[734,428],[779,387],[883,389],[956,430],[943,502],[850,536],[751,513],[734,428]],
 [[163,473],[255,466],[353,483],[499,465],[667,456],[765,435]],
 [[844,92],[844,180],[939,214],[1106,275],[1265,361],[1305,432],[1266,499]],
 [[1266,499],[1132,590],[971,636],[843,698],[845,751],[824,824]]
])for(let i=1;i<line.length;i++)direct(at(...line[i-1]),at(...line[i]));
console.log(routes,"routes from spawn & 3 landings, 6 direct approaches, 3 rings, texture and manifest OK");
