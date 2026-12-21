import assert from "node:assert/strict";
import { test } from "node:test";
import { CARAVAN_CAMP as camp, WATCHTOWER as tower, TOWN_01 as town } from "@upclass/shared/data/maps.ts";
import { IRON_OPEN, MILL_OPEN, CAMP_OPEN, WEST_OPEN } from "@upclass/shared/data/west-access.ts";
import { roomForMap, ROOM_CAMP } from "@upclass/shared/data/world.ts";
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { entryMapFor } from "../../src/world/entry.ts";
import { arrivalPoint, checkLinks, LinkWatcher } from "../../src/world/links.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";

test("camp requires the whole route and never sends players to an unfinished cliff", () => {
  assert.equal(CAMP_OPEN, WEST_OPEN && process.env.UPCLASS_CARAVAN_CAMP === "1");
  assert.equal(roomForMap(camp.id), CAMP_OPEN ? ROOM_CAMP : undefined);
  assert.equal(entryMapFor(camp.id), CAMP_OPEN ? camp.id : town.id);
  assert.deepEqual(camp.links!.map(g => g.id), ["village-checkpoint","tower-road","cliff-pass",...(IRON_OPEN?["mine-descent"]:[])]);
  const world = compileCollision(camp);
  for (const gate of camp.links!) {
    assert.ok(!isBlocked(world,gate.x,gate.y,gate.radius));
    assert.ok(!isBlocked(world,gate.arrive.x,gate.arrive.y,PLAYER.bodyRadius));
    assert.equal(checkLinks(gate.arrive,camp),null);
  }
  const cliff = camp.links![2]!;
  assert.equal(cliff.to,MILL_OPEN ? "windmill-bluff-01" : null);
  assert.equal(checkLinks(cliff,camp),MILL_OPEN ? cliff : null);
  assert.ok(camp.links![0]!.y < camp.spawn.y && camp.links![1]!.x < camp.spawn.x && cliff.x > camp.spawn.x);
});

for (const [a,keyA,b,keyB] of [
  [town,"camp-gate",camp,"village-checkpoint"],
  [tower,"caravan",camp,"tower-road"],
] as const) {
  test("paired passage with no bounce or duplicate ticket: "+keyA,()=>{
    for(const [from,key,to,other] of [[a,keyA,b,keyB],[b,keyB,a,keyA]] as const){
      const gate=from.links!.find(g=>g.id===key)!;
      assert.equal(gate.to,CAMP_OPEN?to.id:null);
      const watcher=new LinkWatcher(from.id,from,new TransferDesk());
      watcher.arm("visitor",gate.arrive);
      assert.equal(watcher.update("visitor",gate.arrive,100),null);
      assert.equal(watcher.update("visitor",gate,150)?.toMapId,CAMP_OPEN?to.id:undefined);
      assert.equal(watcher.update("visitor",gate,200),null);
      if(CAMP_OPEN)assert.deepEqual(arrivalPoint(to,from.id),to.links!.find(g=>g.id===other)!.arrive);
    }
  });
}
