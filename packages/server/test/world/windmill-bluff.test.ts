import assert from "node:assert/strict";
import { test } from "node:test";
import { CARAVAN_CAMP as camp, AMBER_ROOT as forest, WINDMILL_BLUFF as mill, TOWN_01 as town } from "@upclass/shared/data/maps.ts";
import { AMBER_OPEN, MILL_OPEN, CAMP_OPEN } from "@upclass/shared/data/west-access.ts";
import { roomForMap, ROOM_AMBER, ROOM_MILL } from "@upclass/shared/data/world.ts";
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { entryMapFor } from "../../src/world/entry.ts";
import { arrivalPoint, checkLinks, LinkWatcher } from "../../src/world/links.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";

test("the south bridge is the only outbound forest gate and both ends require the full route", () => {
  assert.equal(MILL_OPEN, CAMP_OPEN && process.env.UPCLASS_WINDMILL === "1");
  assert.equal(AMBER_OPEN, MILL_OPEN && process.env.UPCLASS_AMBER_BRIDGE === "1");
  assert.deepEqual(mill.links!.map(g=>g.id), ["camp-pass","amber-bridge"]);
  assert.deepEqual(forest.links!.map(g=>g.id), ["mill-bridge"]);
  assert.equal(town.links!.find(g=>g.id==="amber-gate")!.to,null);
  assert.equal(checkLinks({x:6991,y:1446},forest),null);
  for(const [map,room,enabled] of [[forest,ROOM_AMBER,AMBER_OPEN],[mill,ROOM_MILL,MILL_OPEN]] as const){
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
  [camp,"cliff-pass",mill,"camp-pass",MILL_OPEN],
  [mill,"amber-bridge",forest,"mill-bridge",AMBER_OPEN],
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
