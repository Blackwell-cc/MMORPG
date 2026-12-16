import {readFileSync as read} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {paths,layout} from "./plan.mjs";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {PLAYER} from "@upclass/shared/data/player.ts";
import {RouteGrid,findRoute} from "../../packages/client/src/logic/route.ts";
const root="art/final/hollowwood/",json=p=>JSON.parse(read(root+p));
const map=json("layout.json"),art=json("runtime/manifest.json");
const base=JSON.parse(read("packages/client/public/art/v64/manifest.json"));
assert.deepEqual(JSON.parse(JSON.stringify(layout(base).map)),map);
for(const [f,digest] of Object.entries(json("sha256.json")))assert.equal(createHash("sha256").update(read(root+f)).digest("hex"),digest,f);
const world=compileCollision(map),radius=PLAYER.bodyRadius;
const grid=new RouteGrid(world,{radius});
assert.equal(art.tiles.length,48);
assert.equal(new Set(art.tiles.map(t=>t.x+":"+t.y)).size,48);
for(const p of map.props)assert.ok(art.sprites[p.id] && map.defs[p.id],p.id);
assert.ok(!isBlocked(world,map.spawn.x,map.spawn.y,map.spawn.clearRadius));
for(const goal of [...map.links,...map.links.map(g=>g.arrive),...map.landmarks]){
 assert.ok(!isBlocked(world,goal.x,goal.y,goal.radius??radius),JSON.stringify(goal));
 assert.ok(findRoute(grid,map.spawn,goal)?.length,JSON.stringify(goal));
}
for(const [i,line] of paths.entries()){
 let n=0;
 for(const [x,y] of line){
  if(i===1 && y>4140)continue;
  if(isBlocked(world,x,y,radius+6))n++;
 }
 console.log(i,"segments",line.length,"blocked",n);
 assert.equal(n,0);
}
console.log("Gate rings, arrivals, landmarks, roads, 48 tiles and hashes OK",world.circles.length+world.rects.length,"colliders");
