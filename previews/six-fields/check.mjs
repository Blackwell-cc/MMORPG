// G9.49 — verify old contact geometry and new runtime layers without a player save.
import {root,read,source} from "./common.mjs";
import assert from "node:assert/strict";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {PLAYER} from "@upclass/shared/data/player.ts";
import {findRoute,RouteGrid} from "../../packages/client/src/logic/route.ts";
import {readFileSync} from "node:fs";
let count=0,props=0,paths=0,checks=0;
const files=new Set();
for(let i=0;i<6;i++){
  const old=source(i),dir=root+old.id+"/",m=read(dir+"layout.json"),a=read(dir+"manifest.json");
  for(const key of ["id","width","height","landmarks","spawn","links"])assert.deepEqual(m[key],old[key]);
  assert.equal(m.paintedInGround,false);assert(!a.covers&&!a.canopies);
  assert(!readFileSync(dir+"floor.webp").equals(readFileSync(dir+"map.webp")));
  for(const p of m.props){
    const s=a.sprites[p.id];assert(s && m.defs[p.id],p.id);
    const file=s.file.split("/").pop();files.add(file);
    assert(readFileSync(root+"props/"+file).length>128);
    assert(s.cell[0]>0&&s.cell[1]>0&&s.worldHeight>0);
  }
  const tiles=new Map(a.tiles.map(t=>[t.x+"-"+t.y,t]));
  for(let y=0;y<m.height;y+=720)for(let x=0;x<m.width;x+=960){
    const t=tiles.get(x+"-"+y);
    assert.equal(t.worldWidth,Math.min(960,m.width-x));assert.equal(t.worldHeight,Math.min(720,m.height-y));
    assert.deepEqual(t.cell,[t.worldWidth*2,t.worldHeight*2]);
    assert(readFileSync(dir+t.file).length>100);count++;
  }
  const w=compileCollision(m),prev=compileCollision(old),r=PLAYER.bodyRadius;
  for(let y=0;y<m.height;y+=21)for(let x=0;x<m.width;x+=21){
    assert.equal(isBlocked(w,x,y,r),isBlocked(prev,x,y,r),m.id+" "+x+" "+y);checks++;
  }
  assert(!isBlocked(w,m.spawn.x,m.spawn.y,m.spawn.clearRadius));
  const grid=new RouteGrid(w,{radius:r});
  for(const g of m.links){
    assert(!isBlocked(w,g.x,g.y,g.radius));assert(!isBlocked(w,g.arrive.x,g.arrive.y,r));
    for(const end of [...m.links,...m.landmarks]){
      const path=findRoute(grid,g.arrive,end);
      assert(path?.length && Math.hypot(path.at(-1).x-end.x,path.at(-1).y-end.y)<50,m.id+" "+g.id+" -> "+end.id);
      paths++;
    }
  }
  console.log(m.id,m.props.length,"placements",a.tiles.length,"tiles");
  props+=m.props.length;
}
console.log({props,files:files.size,tiles:count,paths,checks});
