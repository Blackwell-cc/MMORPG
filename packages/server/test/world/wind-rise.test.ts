import assert from "node:assert/strict";
import { test } from "node:test";
import { SUN_RUINS, POLLEN, HOLLOWWOOD_01, WIND_RISE as field, TOWN_01 } from "@upclass/shared/data/maps.ts";
import { WIND_OPEN, SUN_OPEN, POLLEN_OPEN } from "@upclass/shared/data/west-access.ts";
import { ROOM_WIND, roomForMap } from "@upclass/shared/data/world.ts";
import { entryMapFor } from "../../src/world/entry.ts";
import { arrivalPoint, checkLinks, LinkWatcher } from "../../src/world/links.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";


const pairs = [
  ["sun-banners",SUN_RUINS,"wind-descent","x","width"],
  ["forest-lamps",HOLLOWWOOD_01,"wind-lamps","y","height"],
  ["bells-path",POLLEN,"wind-pennants","x","width"],
] as const;

test("Wind Rise requires the Pollen Bells route and has a safe login fallback",()=>{
  assert.equal(WIND_OPEN,POLLEN_OPEN && process.env.UPCLASS_WIND_RISE==="1");
  assert.equal(roomForMap(field.id),WIND_OPEN?ROOM_WIND:undefined);
  assert.equal(entryMapFor(field.id),WIND_OPEN?field.id:TOWN_01.id);
  assert.equal(field.links!.length,3);
});
for(const [key,other,back,axis,size] of pairs){
  test("Wind Rise paired gate · "+key,()=>{
    const gate=field.links!.find(g=>g.id===key)!;
    const reverse=other.links!.find(g=>g.to===field.id);
    if(!WIND_OPEN || (key==="sun-banners" && !SUN_OPEN)){
      assert.equal(gate.to,null);
      assert.equal(checkLinks(gate,field),null);
      assert.equal(reverse,undefined);
      return;
    }
    assert(reverse);
    assert.equal(reverse.id,back);
    assert(Math.abs(gate[axis]/field[size]-reverse[axis]/other[size])<.01);
    const along=axis==="y"?"x":"y";
    const sign=key==="sun-banners"?-1:1;
    assert((gate[along]-gate.arrive[along])*sign>gate.radius);
    assert((reverse.arrive[along]-reverse[along])*sign>reverse.radius);
    for(const [from,g,to,r] of [[field,gate,other,reverse],[other,reverse,field,gate]] as const){
      assert.equal(g.to,to.id);
      assert.equal(checkLinks(g.arrive,from),null);
      const watcher=new LinkWatcher(from.id,from,new TransferDesk());
      watcher.arm("visitor",g.arrive);
      assert.equal(watcher.update("visitor",g.arrive,100),null);
      assert.equal(watcher.update("visitor",g,150)?.toMapId,to.id);
      assert.equal(watcher.update("visitor",g,200),null);
      assert.deepEqual(arrivalPoint(to,from.id),r.arrive);
    }
  });
}
