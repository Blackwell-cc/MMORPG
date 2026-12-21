import assert from "node:assert/strict";
import { test } from "node:test";
import { SPIRIT_WRECK, FROSTGLASS_BASIN as field, TOWN_01 } from "@upclass/shared/data/maps.ts";
import { SHADOW_OPEN, FROST_OPEN, SPIRIT_OPEN } from "@upclass/shared/data/west-access.ts";
import { ROOM_FROST, roomForMap } from "@upclass/shared/data/world.ts";
import { entryMapFor } from "../../src/world/entry.ts";
import { arrivalPoint, checkLinks, LinkWatcher } from "../../src/world/links.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";


const pairs = [
  ["seabed-lamps",SPIRIT_WRECK,"salt-east","y","height"],
] as const;

test("Frostglass Basin requires all adjacent maps and has a safe login fallback",()=>{
  assert.equal(FROST_OPEN,SPIRIT_OPEN && process.env.UPCLASS_FROSTGLASS_BASIN==="1");
  assert.equal(roomForMap(field.id),FROST_OPEN?ROOM_FROST:undefined);
  assert.equal(entryMapFor(field.id),FROST_OPEN?field.id:TOWN_01.id);
  assert.equal(field.links!.length,1+Number(SHADOW_OPEN));
});
for(const [key,other,back,axis,size] of pairs){
  test("Frostglass Basin paired gate · "+key,()=>{
    const gate=field.links!.find(g=>g.id===key)!;
    const reverse=other.links!.find(g=>g.to===field.id);
    if(!FROST_OPEN){
      assert.equal(gate.to,null);
      assert.equal(checkLinks(gate,field),null);
      assert.equal(reverse,undefined);
      return;
    }
    assert(reverse);
    assert.equal(reverse.id,back);
    assert(Math.abs(gate[axis]/field[size]-reverse[axis]/other[size])<.01);
    const along=axis==="y"?"x":"y";
    const sign=-1;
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
