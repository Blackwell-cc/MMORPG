import assert from "node:assert/strict";
import "./areas.js";
import fs from "node:fs";
import {paths} from "../hollowwood/plan.mjs";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {findRoute,RouteGrid} from "../../packages/client/src/logic/route.ts";
const m=JSON.parse(fs.readFileSync("art/final/hollowwood/layout.json"));
const w=compileCollision(m),grid=new RouteGrid(w,{radius:16});
const safe=[m.spawn,...m.links.flatMap(g=>[g,g.arrive])];
const dist=(x,y,pt)=>Math.hypot(x-pt.x,y-pt.y);

const {areas}=globalThis;
const starts=[m.spawn,...m.links.map(link=>link.arrive)];
for (const [x,y,,name] of areas.hollow.sites) {
  assert(!isBlocked(w,x,y,150),name);
  assert(safe.every(p=>dist(x,y,p)>=620),name);
  // Compare to each trail segment, including the space between samples.
  paths.forEach((path,index)=>{
    for(let i=1;i<path.length;i++){
      const [u,v]=path[i-1], dx=path[i][0]-u, dy=path[i][1]-v;
      const t=Math.max(0,Math.min(1,((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy||1)));
      assert(Math.hypot(x-u-dx*t,y-v-dy*t)>=(index<2?340:150),name);
    }
  });
  for(const start of starts){
    const route=findRoute(grid,start,{x,y});
    assert(route?.length && dist(x,y,route.at(-1))<50,name);
  }
}
for(const [id,a] of Object.entries(areas)){
  for(const [,,label,to] of a.gates) if(to) assert(areas[to].gates.some(g=>g[3]===id),label);
  for(const [x,y] of a.sites) assert(x>0 && x<a.size[0] && y>0 && y<a.size[1],id);
}
console.log("Verified",areas.hollow.sites.length*starts.length,"Hollowwood paths and site buffers. Internal preview links paired.");
