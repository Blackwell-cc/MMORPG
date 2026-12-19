import assert from "node:assert/strict";
import { test } from "node:test";
import { PLUM_RIDGE as ridge, SUN_RUINS as sun, TOWN_01 } from "@upclass/shared/data/maps.ts";
import { WIND_OPEN, PLUM_OPEN, SUN_OPEN, WILDWOOD_OPEN } from "@upclass/shared/data/west-access.ts";
import { ROOM_SUN, roomForMap } from "@upclass/shared/data/world.ts";
import { entryMapFor } from "../../src/world/entry.ts";
import { arrivalPoint, checkLinks, LinkWatcher } from "../../src/world/links.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";

test("Sun Ruins · east gate requires Plum Ridge, west requires Wildwood",()=>{
  assert.equal(SUN_OPEN,PLUM_OPEN && process.env.UPCLASS_SUN_RUINS==="1");
  assert.equal(roomForMap(sun.id),SUN_OPEN?ROOM_SUN:undefined);
  assert.equal(entryMapFor(sun.id),SUN_OPEN?sun.id:TOWN_01.id);
  assert.deepEqual(sun.links!.filter(g=>g.to).map(g=>g.id),SUN_OPEN?["plum-arch",...(WILDWOOD_OPEN?["wildwood"]:[]),...(WIND_OPEN?["wind-descent"]:[])]:[]);
  for(const g of sun.links!){
    assert.equal(checkLinks(g.arrive,sun),null);
    if(!g.to)assert.equal(checkLinks(g,sun),null);
  }
  const east=sun.links!.find(g=>g.id==="plum-arch")!,west=ridge.links!.find(g=>g.id==="ruins")!;
  assert(east.x>sun.width*.86 && east.arrive.x<east.x);
  assert(west.x<ridge.width*.12 && west.arrive.x>west.x);
  assert(Math.abs(east.y/sun.height-west.y/ridge.height)<.01);
});
test("Sun Ruins · crossing is reciprocal, arrival stays outside the trigger and tickets do not repeat",()=>{
  for(const [from,key,to,other] of [[sun,"plum-arch",ridge,"ruins"],[ridge,"ruins",sun,"plum-arch"]] as const){
    const gate=from.links!.find(g=>g.id===key)!;
    assert.equal(gate.to,SUN_OPEN?to.id:null);
    const watcher=new LinkWatcher(from.id,from,new TransferDesk());
    watcher.arm("visitor",gate.arrive);
    assert.equal(watcher.update("visitor",gate.arrive,100),null);
    assert.equal(watcher.update("visitor",gate,150)?.toMapId,SUN_OPEN?to.id:undefined);
    assert.equal(watcher.update("visitor",gate,200),null);
    if(SUN_OPEN)assert.deepEqual(arrivalPoint(to,from.id),to.links!.find(g=>g.id===other)!.arrive);
  }
});
