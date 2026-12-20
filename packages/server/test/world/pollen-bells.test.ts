import assert from "node:assert/strict";
import { test } from "node:test";
import { FOREST_STAIRS as stairs, POLLEN as field, TOWN_01 } from "@upclass/shared/data/maps.ts";
import { MOON_OPEN, WIND_OPEN, WEST_OPEN, POLLEN_OPEN } from "@upclass/shared/data/west-access.ts";
import { ROOM_POLLEN, roomForMap } from "@upclass/shared/data/world.ts";
import { entryMapFor } from "../../src/world/entry.ts";
import { arrivalPoint, checkLinks, LinkWatcher } from "../../src/world/links.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";

test("Pollen Bells · east gate requires Forest Stairs, north requires Wind Rise",()=>{
  assert.equal(POLLEN_OPEN,WEST_OPEN && process.env.UPCLASS_POLLEN_BELLS==="1");
  assert.equal(roomForMap(field.id),POLLEN_OPEN?ROOM_POLLEN:undefined);
  assert.equal(entryMapFor(field.id),POLLEN_OPEN?field.id:TOWN_01.id);
  assert.deepEqual(field.links!.filter(g=>g.to).map(g=>g.id),POLLEN_OPEN?["stair-return",...(WIND_OPEN?["wind-pennants"]:[]),...(MOON_OPEN?["mill-lights"]:[])]:[]);
  for(const g of field.links!){
    assert.equal(checkLinks(g.arrive,field),null);
    if(!g.to)assert.equal(checkLinks(g,field),null);
  }
  const east=field.links!.find(g=>g.id==="stair-return")!,west=stairs.links!.find(g=>g.id==="pollen-path")!;
  assert(east.x>field.width*.86 && east.arrive.x<east.x);
  assert.equal(!!west,POLLEN_OPEN);
  if (!west) return;
  assert(west.x<stairs.width*.14 && west.arrive.x>west.x);
  assert(Math.abs(east.y/field.height-west.y/stairs.height)<.01);
});
test("Pollen Bells · crossing is reciprocal, arrival stays outside the trigger and tickets do not repeat",()=>{
  for(const [from,key,to,other] of [[field,"stair-return",stairs,"pollen-path"],[stairs,"pollen-path",field,"stair-return"]] as const){
    const gate=from.links!.find(g=>g.id===key)!;
    if(from===stairs&&!POLLEN_OPEN){assert.equal(gate,undefined);continue;}
    assert.equal(gate.to,POLLEN_OPEN?to.id:null);
    const watcher=new LinkWatcher(from.id,from,new TransferDesk());
    watcher.arm("visitor",gate.arrive);
    assert.equal(watcher.update("visitor",gate.arrive,100),null);
    assert.equal(watcher.update("visitor",gate,150)?.toMapId,POLLEN_OPEN?to.id:undefined);
    assert.equal(watcher.update("visitor",gate,200),null);
    if(POLLEN_OPEN)assert.deepEqual(arrivalPoint(to,from.id),to.links!.find(g=>g.id===other)!.arrive);
  }
});
