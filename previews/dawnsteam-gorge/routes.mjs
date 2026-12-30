// Run as a standalone test so flag changes do not leak into other suites.
import assert from "node:assert/strict";
const locked = process.argv.includes("--locked");
for (const k of ["HOLLOWWOOD","WEST_FIELDS","CARAVAN_CAMP","WINDMILL","AMBER_BRIDGE","CRYSTAL_CAVERN","BELL_PINES","PLUM_RIDGE","SUN_RUINS","WILDWOOD","POLLEN_BELLS","WIND_RISE","MOON_MIRROR","THUNDER_PLATEAU","IRONWHORL_QUARRY","SPIRIT_WRECK","FROSTGLASS_BASIN","EMBERCLIFF_FLATS","SHADOWVEIL_PAVILION","WINTERSTORM_PASS","WHITECROWN_GLACIER","JADECRAG_VALLEY","CLOUDWING_RIDGE","DAWNSTEAM_GORGE"])
  process.env["UPCLASS_"+k] = locked ? "0" : "1";
const { atlasRoute, atlasMapIds } = await import("../../packages/client/src/ui/atlas.ts");
const { gateLegs, WorldJourney } = await import("../../packages/client/src/logic/world-journey.ts");
const { layoutForMap, roomForMap } = await import("@upclass/shared/data/world.ts");
const { PLAYER } = await import("@upclass/shared/data/player.ts");
const { collisionFor } = await import("../../packages/client/src/logic/map-collision.ts");
const { ClickMover } = await import("../../packages/client/src/logic/click-move.ts");
const { moveBody, isBlocked, buildCollisionGrid } = await import("@upclass/shared/rules/collision.ts");
const { normalize } = await import("../../packages/client/src/logic/input.ts");
const ids=atlasMapIds, keys=["n","ne","e","nw","c","se","w","sw","s","n-04","n-05","w-02","w-01","w-05","w-03","w-07","s-02","s-03","s-04","e-05","s-01","e-03","e-01","n-03","n-06","n-02","n-01"];
const active=keys.filter(k=>roomForMap(ids[k]));
assert.equal(active.length,locked?2:27);
let pairs=0, runs=0;
for(const a of keys)for(const b of keys){
  const path=atlasRoute(a,b).map(k=>ids[k]);
  const legs=gateLegs(ids[a],path);
  if(a===b||!active.includes(a)||!active.includes(b)){
    assert.equal(legs.length,0);continue;
  }
  // Compare UI routing with shortest hop count from live server layouts.
  const distance=new Map([[ids[a],0]]);
  for(const [node,hops] of distance)for(const g of layoutForMap(node).links){
    if(g.to && roomForMap(g.to) && !distance.has(g.to))distance.set(g.to,hops+1);
  }
  assert.equal(legs.length,distance.get(ids[b]),a+" -> "+b);
  const j=new WorldJourney(legs);
  for(const leg of legs){
    assert.equal(j.current,leg);
    assert(!j.transfer(leg.from,leg.to,"other",0));
    j.reachedGate(1);assert(!j.timedOut(100));assert(j.timedOut(6000));
    assert(j.transfer(leg.from,leg.to,leg.gate.id,100));
    assert(!j.timedOut(8000));
    assert.equal(j.arrive(leg.to),leg.to===ids[b]?"done":"next");
  }
  assert.equal(j.current,undefined);
  pairs++;
}
assert.deepEqual(gateLegs(ids.ne,[ids.ne,ids.c,ids.ne]),[]);
assert.deepEqual(gateLegs(ids.ne,[ids.ne,ids.sw]),[]);
assert.deepEqual(gateLegs(ids.ne,[ids.ne,"locked"]),[]);
const redirected=new WorldJourney(gateLegs(ids.ne,[ids.ne,ids.c]));
assert.equal(redirected.arrive(ids.c),"unexpected");
assert(redirected.transfer(ids.ne,ids.c,redirected.current.gate.id,0));
assert.equal(redirected.arrive(ids.e),"unexpected");
console.log(pairs,"ordered atlas pairs, locked/invalid, timeout and redirect OK");
for(const key of active){
  const layout=layoutForMap(ids[key]),world=collisionFor(layout.id,layout);
  const exits=layout.links.filter(g=>g.to&&roomForMap(g.to));
  const mover=new ClickMover({radius:PLAYER.bodyRadius});
  mover.setWorld(world,exits);
  for(const entry of exits)for(const gate of exits){
    if(entry===gate)continue;
    const note=key+" "+entry.id+" -> "+gate.id;
    let p=entry.arrive;
    assert(mover.start(p,{x:gate.x,y:gate.y,kind:"ground"},0),note);
    let crossed;
    const dt=1000/30;
    for(let t=dt;t<120000&&mover.active;t+=dt){
      const v=normalize(mover.steer(p,t,p)),step=PLAYER.walkSpeed*dt/1000;
      p=moveBody(world,p.x,p.y,v.x*step,v.y*step,PLAYER.bodyRadius);
      crossed=exits.find(g=>Math.hypot(g.x-p.x,g.y-p.y)<=g.radius);
      if(crossed)break;
    }
    assert.equal(crossed?.id,gate.id,note+" "+mover.log.at(-1)?.stop);
    mover.cancel("transfer",p,performance.now());runs++;
  }
}
assert.equal(runs,locked?0:160);
console.log(runs,"arrival-to-exit walks at 30 fps OK");

// Test actual click movement between every landmark and the gate arrival,
// including the detour around the salt ridge. A flood fill alone cannot prove this.
if(!locked){
  const layout=layoutForMap(ids["n-01"]),world=collisionFor(layout.id,layout);
  const exits=layout.links.filter(g=>g.to);
  const {bossReserve}=await import("./plan.mjs");
  // At 20-unit intervals the flood fill also checks the full segment between cells.
  // Closing the intended choke must make the entire boss basin unreachable.
  const barrier=bossReserve.access.blockedTest;
  const sealed={...world,rects:[...world.rects,{x0:barrier.x-barrier.width/2,x1:barrier.x+barrier.width/2,y0:barrier.y-barrier.height/2,y1:barrier.y+barrier.height/2}]};
  sealed.grid=buildCollisionGrid(sealed);
  const reaches=(collision)=>{
    const step=20,cols=Math.floor(layout.width/step),rows=Math.floor(layout.height/step);
    const bossCell=Math.round(bossReserve.x/step)+Math.round(bossReserve.y/step)*cols;
    const entry=bossReserve.access.entry;
    const goal=Math.round(entry.x/step)+Math.round(entry.y/step)*cols;
    const queue=[bossCell],seen=new Uint8Array(cols*rows);seen[bossCell]=1;
    for(let at=0;at<queue.length;at++){
      const k=queue[at];if(k===goal)return true;
      const x=k%cols,y=Math.floor(k/cols);
      for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
        const nx=x+dx,ny=y+dy;if(nx<1||nx>=cols||ny<1||ny>=rows)continue;
        const n=nx+ny*cols;if(seen[n])continue;
        if(isBlocked(collision,nx*step,ny*step,PLAYER.bodyRadius)||isBlocked(collision,(x+dx/2)*step,(y+dy/2)*step,PLAYER.bodyRadius))continue;
        seen[n]=1;queue.push(n);
      }
    }
    return false;
  };
  assert(reaches(world),"secret passage must be open");
  assert(!reaches(sealed),"boss arena has an unintended second entrance");
  console.log("Secret passage verified: sealing the narrow cleft isolates the boss arena.");
  let clear=0;for(let dx=-bossReserve.radiusX;dx<=bossReserve.radiusX;dx+=40)for(let dy=-bossReserve.radiusY;dy<=bossReserve.radiusY;dy+=40){if((dx/bossReserve.radiusX)**2+(dy/bossReserve.radiusY)**2>1)continue;assert(!isBlocked(world,bossReserve.x+dx,bossReserve.y+dy,PLAYER.bodyRadius),`boss clearance ${dx},${dy}`);clear++;} console.log(clear,"clear boss reserve samples");
  const mover=new ClickMover({radius:PLAYER.bodyRadius});
  mover.setWorld(world,exits);
  const spots=[...layout.links.map(g=>({id:g.id,...g.arrive})),...layout.landmarks];
  let trips=0,detour=false;
  for(const a of spots)for(const b of spots){
    if(a===b)continue;
    const note=a.id+" -> "+b.id;
    let p={x:a.x,y:a.y};
    assert(mover.start(p,{x:b.x,y:b.y,kind:"ground"},0),note);
    const dt=1000/30;
    for(let t=dt;t<120000&&mover.active;t+=dt){
      const v=normalize(mover.steer(p,t,p)), step=PLAYER.walkSpeed*dt/1000;
      p=moveBody(world,p.x,p.y,v.x*step,v.y*step,PLAYER.bodyRadius);
      if(Math.abs((b.x-a.x)*(a.y-p.y)-(a.x-p.x)*(b.y-a.y))/Math.hypot(b.x-a.x,b.y-a.y)>150)detour=true;
      for(const g of exits)assert(Math.hypot(p.x-g.x,p.y-g.y)>g.radius,note);
    }
    assert.equal(mover.log.at(-1)?.stop,"arrived",note);
    assert(Math.hypot(p.x-b.x,p.y-b.y)<42,note);
    trips++;
  }
  assert(detour,"The path must detour around the thermal ridge");
  console.log(trips,"walks between Dawnsteam arrivals and landmarks OK");
}
