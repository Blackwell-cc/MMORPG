import assert from "node:assert/strict";
import { test } from "node:test";
import { FOREST_STAIRS as stairs, WATCHTOWER as tower, HOLLOWWOOD_01 as forest, TOWN_01 as town } from "@upclass/shared/data/maps.ts";
import { CAMP_OPEN, WEST_OPEN } from "@upclass/shared/data/west-access.ts";
import { roomForMap, ROOM_STAIRS, ROOM_WATCHTOWER } from "@upclass/shared/data/world.ts";
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { entryMapFor } from "../../src/world/entry.ts";
import { arrivalPoint, checkLinks, LinkWatcher } from "../../src/world/links.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";

test("western maps restore only when both options are enabled", () => {
  for (const [map, room] of [[stairs, ROOM_STAIRS],[tower, ROOM_WATCHTOWER]] as const) {
    assert.equal(roomForMap(map.id), WEST_OPEN ? room : undefined);
    assert.equal(entryMapFor(map.id), WEST_OPEN ? map.id : town.id);
    const world=compileCollision(map);
    for (const g of map.links!) {
      assert.ok(!isBlocked(world,g.x,g.y,g.radius));
      assert.ok(!isBlocked(world,g.arrive.x,g.arrive.y,PLAYER.bodyRadius));
      assert.equal(checkLinks(g.arrive,map),null);
    }
  }
  const caravan=tower.links!.find(g=>g.id==="caravan")!;
  assert.equal(caravan.to,CAMP_OPEN ? "caravan-camp-01" : null);
  assert.equal(checkLinks(caravan,tower),CAMP_OPEN ? caravan : null);
});

for (const [a,keyA,b,keyB] of [
  [forest,"moss-pass",stairs,"moss-pass"],
  [town,"steps-gate",stairs,"village-stairs"],
  [stairs,"south-bridge",tower,"north-bridge"],
] as const) {
  test("paired passage with no bounce or duplicate ticket: "+keyA,()=>{
    for(const [from,key,to,other] of [[a,keyA,b,keyB],[b,keyB,a,keyA]] as const){
      const gate=from.links!.find(g=>g.id===key)!;
      assert.equal(gate.to,WEST_OPEN?to.id:null);
      const watcher=new LinkWatcher(from.id,from,new TransferDesk());
      watcher.arm("visitor",gate.arrive);
      assert.equal(watcher.update("visitor",gate.arrive,100),null);
      assert.equal(watcher.update("visitor",gate,150)?.toMapId,WEST_OPEN?to.id:undefined);
      assert.equal(watcher.update("visitor",gate,200),null);
      if(WEST_OPEN)assert.deepEqual(arrivalPoint(to,from.id),to.links!.find(g=>g.id===other)!.arrive);
    }
  });
}
