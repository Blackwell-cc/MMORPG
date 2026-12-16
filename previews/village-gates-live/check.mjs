import assert from "node:assert/strict";
import { TOWN_01,MEADOW_01 } from "../../packages/shared/src/data/maps.ts";
import { PLAYER } from "../../packages/shared/src/data/player.ts";
import { FIELD_MONSTER_TYPE_IDS,MONSTER_TYPES } from "../../packages/shared/src/data/slime.ts";
import { compileCollision,moveBody,isBlocked } from "../../packages/shared/src/rules/collision.ts";
import { installed,town } from "./layout.mjs";
import { checkAssets } from "./check-assets.mjs";
import { GATE_IDS } from "./town-gates.ts";
import { gateStatus,fieldRange } from "./paint-village.ts";
import "./review-data.js";
const w=compileCollision(town);
const radius=PLAYER.bodyRadius, {routes}=globalThis.walkReview;
const field=fieldRange(FIELD_MONSTER_TYPE_IDS,MONSTER_TYPES);
assert.deepEqual(field,[1,6]);
assert.equal(fieldRange(["missing"],{}),undefined);
assert.deepEqual(town.links.map(l=>l.id),GATE_IDS);
assert.deepEqual(town.links.map(l=>l.to),["meadow-01",null,null,null]);
assert.equal(MEADOW_01.links.find(l=>l.id==="cave").to,null);
checkAssets(town,installed,globalThis.walkReview.directions);
assert.deepEqual(town.links[0],TOWN_01.links[0]);
assert(!isBlocked(w,town.spawn.x,town.spawn.y,town.spawn.clearRadius));
assert.equal(gateStatus(5,[9,12]).key,"danger");
assert.equal(gateStatus(6,[9,12]).key,"near");
assert.equal(gateStatus(9,[9,12]).key,"match");
assert.equal(gateStatus(12,[9,12]).key,"match");
assert.equal(gateStatus(13,[9,12]).key,"easy");
assert.equal(gateStatus(2,undefined).key,"unknown");
assert.equal(gateStatus(1,field).key,"match");
function travel(points,r) {
  let total=0,samples=0;
  let p={x:points[0][0],y:points[0][1]};
  for (const [x,y] of points.slice(1)){
    const step=Math.ceil(Math.hypot(x-p.x,y-p.y)/4);
    const dx=(x-p.x)/step,dy=(y-p.y)/step;
    total+=Math.hypot(x-p.x,y-p.y);
    for(let n=0;n<step;n++){
      const q=moveBody(w,p.x,p.y,dx,dy,r);
      assert(!isBlocked(w,q.x,q.y,r));
      assert(Math.hypot(q.x-p.x-dx,q.y-p.y-dy)<.001,"blocked near "+JSON.stringify(q));
      samples++;p=q;
    }
    assert(Math.hypot(p.x-x,p.y-y)<.001);
  }
  return {distance:Math.round(total),seconds:+(total/PLAYER.walkSpeed).toFixed(1),samples};
}
for(const [i,link] of town.links.entries()){
  const {x,y,arrive:a,radius:zone}=link;
  const route=routes[i];
  assert.deepEqual(route[0],[3840,2280]);
  assert.deepEqual(route.at(-1),[x,y]);
  assert(!isBlocked(w,x,y,zone),"ring intersects a collider");
  assert(!isBlocked(w,a.x,a.y,radius));
  assert(Math.hypot(x-a.x,y-a.y)>zone+radius);
  const back=[[a.x,a.y],...route.slice(0,-2).reverse()];
  const out=travel(route,radius);
  travel([...route].reverse(),radius);
  travel(route,33);
  travel([[a.x,a.y],[x,y]],radius);
  console.log(link.id,JSON.stringify({out,back:travel(back,radius)}));
}
const west=town.links.find(l=>l.id==="steps-gate");
const stair=town.props.find(p=>p.id===west.id);
const last=routes[3].slice(-3);
assert(last.every(([x,y],i)=>y===west.y&&(!i||last[i-1][0]>x)));
assert(west.arrive.x>west.x+west.radius && west.arrive.y===west.y);
assert(stair.x<west.x && stair.y<west.y);
assert(stair.x-1470*424/1509<0,"top landing must extend to left map edge");
travel([[west.arrive.x,west.y],[100,west.y]],radius);
travel([[100,west.y],[west.arrive.x,west.y]],radius);
assert(isBlocked(w,80,west.y,radius),"west boundary must still block exiting");
assert.equal(west.to,null);
console.log("West: horizontal approach, stairs to x=100, return, closed boundary OK");
