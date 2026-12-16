import assert from "node:assert/strict";
import {readFileSync as read} from "node:fs";
import {plan} from "./plan.mjs";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {PLAYER} from "@upclass/shared/data/player.ts";
import {findRoute,RouteGrid} from "../../packages/client/src/logic/route.ts";
for(const key of ["steps","tower"]){
  const {layout:m}=plan(key);
  const dir="art/final/west-fields/"+m.id+"/";
  assert.deepEqual(JSON.parse(read(dir+"layout.json")),m);
  assert.equal(read(dir+m.id+".webp").toString("ascii",8,12),"WEBP");
  const w=compileCollision(m), r=PLAYER.bodyRadius, grid=new RouteGrid(w,{radius:r});
  const free=(p,r)=>assert(!isBlocked(w,p.x,p.y,r),JSON.stringify(p));
  const direct=(a,b)=>{
    for(let i=0;i<=500;i++)free({x:a.x+(b.x-a.x)*i/500,y:a.y+(b.y-a.y)*i/500},r);
  };
  free(m.spawn,m.spawn.clearRadius);
  for(const l of m.links){
    free(l,l.radius);free(l.arrive,r);direct(l.arrive,l);
    assert(Math.hypot(l.x-l.arrive.x,l.y-l.arrive.y)>l.radius+r);
  }
  for(const s of m.landmarks)free(s,72);
  let n=0;
  for(const start of [m.spawn,...m.links.map(l=>l.arrive)])for(const goal of [...m.landmarks,...m.links]){
    const route=findRoute(grid,start,goal);
    assert(route?.length&&Math.hypot(route.at(-1).x-goal.x,route.at(-1).y-goal.y)<50,goal.id);n++;
  }
  if(key==="steps"){
    const sun=m.landmarks.find(p=>p.id==="sun");
    for(const p of [m.spawn,m.links[1].arrive,m.links[2].arrive])direct(p,sun);
  }else{
    for(const p of m.landmarks.slice(1,3))direct({x:p.x,y:1500},p);
    assert.equal(m.links[1].to,null);
  }
  console.log(m.id,n,"routes, spawn, landings and straight approaches OK");
}
