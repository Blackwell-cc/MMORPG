import assert from "node:assert/strict";
import { test } from "node:test";
import { MEADOW_01 as meadow, CRYSTAL_CAVERN as crystal, CARAVAN_CAMP as camp, AMBER_ROOT as forest, WINDMILL_BLUFF as mill, TOWN_01 as town } from "@upclass/shared/data/maps.ts";
import { SPIRIT_OPEN, CRYSTAL_OPEN, AMBER_OPEN, MILL_OPEN, CAMP_OPEN } from "@upclass/shared/data/west-access.ts";
import { roomForMap, ROOM_CRYSTAL, ROOM_AMBER, ROOM_MILL } from "@upclass/shared/data/world.ts";
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { entryMapFor } from "../../src/world/entry.ts";
import { arrivalPoint, checkLinks, LinkWatcher } from "../../src/world/links.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";

test("the village arch, south bridge and crystal cave follow their switches", () => {
  assert.equal(MILL_OPEN, CAMP_OPEN && process.env.UPCLASS_WINDMILL === "1");
  assert.equal(AMBER_OPEN, MILL_OPEN && process.env.UPCLASS_AMBER_BRIDGE === "1");
  assert.deepEqual(mill.links!.map(g=>g.id), ["camp-pass","amber-bridge",...(SPIRIT_OPEN?["wreck-south"]:[])]);
  assert.deepEqual(forest.links!.map(g=>g.id), ["mill-bridge","market-arch","crystal-cave"]);
  assert.equal(town.links!.find(g=>g.id==="amber-gate")!.to,AMBER_OPEN ? forest.id : null);
  const cave=forest.links!.find(g=>g.id==="crystal-cave")!;
  assert.equal(CRYSTAL_OPEN, AMBER_OPEN && process.env.UPCLASS_CRYSTAL_CAVERN === "1");
  assert.equal(checkLinks(cave,forest)?.id ?? null,CRYSTAL_OPEN ? cave.id : null);
  assert.deepEqual(crystal.links!.map(g=>g.id),["meadow-pass","amber-arch"]);
  assert.ok(crystal.links![0]!.x < crystal.width/6 && crystal.links![1]!.y > crystal.height*4/5);
  assert.ok(meadow.links!.find(g=>g.id==="crystal-gate")!.x > meadow.width*5/6);
  assert.equal(meadow.links!.find(g=>g.id==="cave")!.to,null);
  assert.ok(Math.abs(crystal.width*crystal.height/(meadow.width*meadow.height)-17725/33176)<.001);
  assert.ok(cave.y < forest.height/6 && forest.links![1]!.x < forest.width/6);
  assert.ok(town.links!.find(g=>g.id==="amber-gate")!.x > town.width*5/6);
  assert.ok(Math.abs(forest.width*forest.height/(7680*4320)-1.2)<0.002);
  assert.ok(!isBlocked(compileCollision(forest),forest.links![1]!.arrive.x,forest.links![1]!.arrive.y,PLAYER.bodyRadius));
  for(const [map,room,enabled] of [[crystal,ROOM_CRYSTAL,CRYSTAL_OPEN],[forest,ROOM_AMBER,AMBER_OPEN],[mill,ROOM_MILL,MILL_OPEN]] as const){
    assert.equal(roomForMap(map.id),enabled ? room : undefined);
    assert.equal(entryMapFor(map.id),enabled ? map.id : town.id);
    const world=compileCollision(map);
    assert(!isBlocked(world,map.spawn.x,map.spawn.y,map.spawn.clearRadius));
    for(const g of map.links!){
      assert(!isBlocked(world,g.x,g.y,g.radius));
      assert(!isBlocked(world,g.arrive.x,g.arrive.y,PLAYER.bodyRadius));
      assert.equal(checkLinks(g.arrive,map),null);
    }
  }
  assert(mill.links![0]!.x < mill.width/8 && camp.links![2]!.x > camp.width*7/8);
  assert(mill.links![1]!.y < mill.height/4 && forest.links![0]!.y > forest.height*3/4);
});

for (const [a,keyA,b,keyB,open] of [
  [meadow,"crystal-gate",crystal,"meadow-pass",CRYSTAL_OPEN],
  [forest,"crystal-cave",crystal,"amber-arch",CRYSTAL_OPEN],
  [camp,"cliff-pass",mill,"camp-pass",MILL_OPEN],
  [mill,"amber-bridge",forest,"mill-bridge",AMBER_OPEN],
  [town,"amber-gate",forest,"market-arch",AMBER_OPEN],
] as const) {
  test("both directions, correct landing, no repeat ticket: "+keyA,()=>{
    for(const [from,key,to,other] of [[a,keyA,b,keyB],[b,keyB,a,keyA]] as const){
      const gate=from.links!.find(g=>g.id===key)!;
      assert.equal(gate.to,open?to.id:null);
      const watcher=new LinkWatcher(from.id,from,new TransferDesk());
      watcher.arm("visitor",gate.arrive);
      assert.equal(watcher.update("visitor",gate.arrive,100),null);
      assert.equal(watcher.update("visitor",gate,150)?.toMapId,open?to.id:undefined);
      assert.equal(watcher.update("visitor",gate,200),null);
      if(open)assert.deepEqual(arrivalPoint(to,from.id),to.links!.find(g=>g.id===other)!.arrive);
    }
  });
}
