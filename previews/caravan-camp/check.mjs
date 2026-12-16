import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {layout as m,at,canopies,covers} from "./plan.mjs";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {PLAYER} from "@upclass/shared/data/player.ts";
import {findRoute,RouteGrid} from "../../packages/client/src/logic/route.ts";
const dir="art/final/caravan-camp/";
const hashes=JSON.parse(read(dir+"hashes.json"));
for(const [name,h] of [["selected.png",hashes.selected],[m.id+".webp",hashes.webp]])
  assert.equal(createHash("sha256").update(read(dir+name)).digest("hex"),h);
assert.deepEqual(JSON.parse(read(dir+"layout.json")),m);
const meta=JSON.parse(read(dir+"manifest.json"));
assert.deepEqual(meta.canopies,canopies);assert.deepEqual(meta.covers,covers);
assert.deepEqual(m.links.map(g=>g.to),["town-01","watchtower-01",null]);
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
for(const site of m.landmarks)free(site,site.id==="tents"?30:96);
let routes=0;
for(const start of [m.spawn,...m.links.map(g=>g.arrive)])for(const goal of [...m.landmarks,...m.links]){
  const path=findRoute(grid,start,goal);
  assert(path?.length&&Math.hypot(path.at(-1).x-goal.x,path.at(-1).y-goal.y)<50,goal.id);
  routes++;
}
for(const [i,x,y] of [[0,657,475],[1,243,253],[2,1306,320],[3,521,574],[4,1390,460]])direct(at(x,y),m.landmarks[i]);
console.log(routes,"routes from spawn & 3 landings, 5 direct approaches, 3 rings, texture and manifest OK");
