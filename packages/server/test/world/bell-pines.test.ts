import assert from "node:assert/strict";
import { test } from "node:test";
import { MEADOW_01 as meadow, BELL_PINES as pines, TOWN_01 } from "@upclass/shared/data/maps.ts";
import { CLOUDWING_OPEN, JADECRAG_OPEN, PINES_OPEN, PLUM_OPEN } from "@upclass/shared/data/west-access.ts";
import { ROOM_PINES, roomForMap } from "@upclass/shared/data/world.ts";
import { entryMapFor } from "../../src/world/entry.ts";
import { arrivalPoint, checkLinks, LinkWatcher } from "../../src/world/links.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";

test("Bell Pines · independent switch, west trail follows Plum Ridge, fallback to town on rollback",()=>{
  assert.equal(PINES_OPEN,process.env.UPCLASS_BELL_PINES==="1");
  assert.equal(roomForMap(pines.id),PINES_OPEN?ROOM_PINES:undefined);
  assert.equal(entryMapFor(pines.id),PINES_OPEN?pines.id:TOWN_01.id);
  assert.deepEqual(pines.links!.filter(g=>g.to).map(g=>g.id),[...(PINES_OPEN?["meadow-towers"]:[]),...(CLOUDWING_OPEN?["ridge"]:[]),...(PLUM_OPEN&&PINES_OPEN?["trail"]:[]),...(JADECRAG_OPEN?["beacons"]:[])]);
  for(const g of pines.links!){
    assert.equal(checkLinks(g.arrive,pines),null);
    if(!g.to)assert.equal(checkLinks(g,pines),null);
    else if(g.id==="trail")assert(g.x<pines.width*.1 && g.arrive.x>g.x);
    else if(g.id==="ridge")assert(g.y<pines.height*.1 && g.arrive.y>g.y);
    else if(g.id==="beacons")assert(g.x>pines.width*.9 && g.arrive.x<g.x); // G9.112 ประตูตะวันออกไปหุบเขาศิลาหยก
    else assert(g.y>pines.height*.9 && g.arrive.y<g.y);
  }
});

for (const [a,keyA,b,keyB,open] of [
  [meadow,"reserve-gate",pines,"meadow-towers",PINES_OPEN],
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
