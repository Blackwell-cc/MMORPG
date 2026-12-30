import assert from "node:assert/strict";
import { test } from "node:test";
import { SUN_RUINS as ruins, WILDWOOD as wood, TOWN_01 } from "@upclass/shared/data/maps.ts";
import { DAWNSTEAM_OPEN, SUN_OPEN, WILDWOOD_OPEN } from "@upclass/shared/data/west-access.ts";
import { ROOM_WILDWOOD, roomForMap } from "@upclass/shared/data/world.ts";
import { entryMapFor } from "../../src/world/entry.ts";
import { arrivalPoint, checkLinks, LinkWatcher } from "../../src/world/links.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";

test("Wildwood · east gate requires Sun Ruins, all other directions stay sealed",()=>{
  assert.equal(WILDWOOD_OPEN,SUN_OPEN && process.env.UPCLASS_WILDWOOD==="1");
  assert.equal(roomForMap(wood.id),WILDWOOD_OPEN?ROOM_WILDWOOD:undefined);
  assert.equal(entryMapFor(wood.id),WILDWOOD_OPEN?wood.id:TOWN_01.id);
  assert.deepEqual(wood.links!.filter(g=>g.to).map(g=>g.id),WILDWOOD_OPEN?["sun-arch",...(DAWNSTEAM_OPEN?["high-pass"]:[])]:[]);
  for(const g of wood.links!){
    assert.equal(checkLinks(g.arrive,wood),null);
    if(!g.to)assert.equal(checkLinks(g,wood),null);
  }
  const east=wood.links!.find(g=>g.id==="sun-arch")!,west=ruins.links!.find(g=>g.id==="wildwood")!;
  assert(east.x>wood.width*.86 && east.arrive.x<east.x);
  assert(west.x<ruins.width*.14 && west.arrive.x>west.x);
  assert(Math.abs(east.y/wood.height-west.y/ruins.height)<.01);
});
test("Wildwood · crossing is reciprocal, arrival stays outside the trigger and tickets do not repeat",()=>{
  for(const [from,key,to,other] of [[wood,"sun-arch",ruins,"wildwood"],[ruins,"wildwood",wood,"sun-arch"]] as const){
    const gate=from.links!.find(g=>g.id===key)!;
    assert.equal(gate.to,WILDWOOD_OPEN?to.id:null);
    const watcher=new LinkWatcher(from.id,from,new TransferDesk());
    watcher.arm("visitor",gate.arrive);
    assert.equal(watcher.update("visitor",gate.arrive,100),null);
    assert.equal(watcher.update("visitor",gate,150)?.toMapId,WILDWOOD_OPEN?to.id:undefined);
    assert.equal(watcher.update("visitor",gate,200),null);
    if(WILDWOOD_OPEN)assert.deepEqual(arrivalPoint(to,from.id),to.links!.find(g=>g.id===other)!.arrive);
  }
});
