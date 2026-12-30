import assert from "node:assert/strict";
import { test } from "node:test";
import { PLUM_RIDGE as ridge, HOLLOWWOOD_01 as grove, BELL_PINES as pines, TOWN_01 } from "@upclass/shared/data/maps.ts";
import { PINES_OPEN, HOLLOWWOOD_OPEN, PLUM_OPEN, SUN_OPEN } from "@upclass/shared/data/west-access.ts";
import { ROOM_PLUM, roomForMap } from "@upclass/shared/data/world.ts";
import { entryMapFor } from "../../src/world/entry.ts";
import { arrivalPoint, checkLinks, LinkWatcher } from "../../src/world/links.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";

test("Plum Ridge · Hollowwood required, other two gates follow their destination",()=>{
  assert.equal(PLUM_OPEN,HOLLOWWOOD_OPEN && process.env.UPCLASS_PLUM_RIDGE==="1");
  assert.equal(roomForMap(ridge.id),PLUM_OPEN?ROOM_PLUM:undefined);
  assert.equal(entryMapFor(ridge.id),PLUM_OPEN?ridge.id:TOWN_01.id);
  assert.deepEqual(ridge.links!.filter(g=>g.to).map(g=>g.id),PLUM_OPEN?[...(PINES_OPEN?["pine-trail"]:[]),"root-arch",...(SUN_OPEN?["ruins"]:[])]:[]);
  for(const g of ridge.links!){
    assert.equal(checkLinks(g.arrive,ridge),null);
    if(!g.to)assert.equal(checkLinks(g,ridge),null);
    if(g.id==="pine-trail")assert(g.x>ridge.width*.9 && g.arrive.x<g.x);
    if(g.id==="root-arch")assert(g.y>ridge.height*.9 && g.arrive.y<g.y);
  }
});

for (const [a,keyA,b,keyB,open] of [
  [ridge,"pine-trail",pines,"trail",PLUM_OPEN&&PINES_OPEN],
  [ridge,"root-arch",grove,"plum-pass",PLUM_OPEN],
] as const) {
  test("both directions, correct landing, no repeat ticket: "+keyA,()=>{
    for(const [from,key,to,other] of [[a,keyA,b,keyB],[b,keyB,a,keyA]] as const){
      const gate=from.links!.find(g=>g.id===key);
      if(!gate && !open && key==="plum-pass")continue;
      assert(gate);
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
