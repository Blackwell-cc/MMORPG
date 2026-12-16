import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {layout as m,at,canopies,covers,forest} from "./plan.mjs";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {PLAYER} from "@upclass/shared/data/player.ts";
import {findRoute,RouteGrid} from "../../packages/client/src/logic/route.ts";
const dir="art/final/windmill-bluff/";
const hashes=JSON.parse(read(dir+"hashes.json"));
for(const [name,h] of [["selected.png",hashes.selected],[m.id+".webp",hashes[m.id]],["south-bridge.png",hashes.bridge],[forest.id+".webp",hashes[forest.id]]])
  assert.equal(createHash("sha256").update(read(dir+name)).digest("hex"),h);
assert.deepEqual(JSON.parse(read(dir+"layout.json")),m);
const meta=JSON.parse(read(dir+"manifest.json"));
assert.deepEqual(meta.canopies,canopies);assert.deepEqual(meta.covers,covers);
assert.deepEqual(m.links.map(g=>g.to),["caravan-camp-01",forest.id]);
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
for(const site of m.landmarks)free(site,site.id==="mill"?42:96);
let routes=0;
for(const start of [m.spawn,...m.links.map(g=>g.arrive)])for(const goal of [...m.landmarks,...m.links]){
  const path=findRoute(grid,start,goal);
  assert(path?.length&&Math.hypot(path.at(-1).x-goal.x,path.at(-1).y-goal.y)<50,goal.id);
  routes++;
}
for(const [i,x,y] of [[0,955,537],[1,462,366],[2,1298,207],[3,600,658],[4,964,557]])direct(at(x,y),m.landmarks[i]);
const f=compileCollision(forest),south=forest.links[0],fg=new RouteGrid(f,{radius:r});
assert.equal(south.to,m.id);
assert(!isBlocked(f,south.x,south.y,south.radius));
assert(!isBlocked(f,forest.spawn.x,forest.spawn.y,forest.spawn.clearRadius));
for(let y=south.arrive.y;y<=south.y;y++)assert(!isBlocked(f,south.x,y,r));
for(const p of [south,...forest.landmarks]){
  const route=findRoute(fg,south.arrive,p);
  assert(route?.length&&Math.hypot(route.at(-1).x-p.x,route.at(-1).y-p.y)<50,p.id);
}
console.log(routes,"windmill routes, 5 direct approaches, 11 forest routes, 3 rings, textures and manifest OK");
