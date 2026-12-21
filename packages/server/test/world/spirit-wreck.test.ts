import assert from "node:assert/strict";
import { test } from "node:test";
import { WINDMILL_BLUFF, IRONWHORL_QUARRY, SPIRIT_WRECK as field, TOWN_01 } from "@upclass/shared/data/maps.ts";
import { FROST_OPEN, SPIRIT_OPEN, MILL_OPEN, IRON_OPEN } from "@upclass/shared/data/west-access.ts";
import { ROOM_SPIRIT, roomForMap } from "@upclass/shared/data/world.ts";
import { entryMapFor } from "../../src/world/entry.ts";
import { arrivalPoint, checkLinks, LinkWatcher } from "../../src/world/links.ts";
import { TransferDesk } from "../../src/world/transfer-desk.ts";


const pairs = [
  ["wheat-road",WINDMILL_BLUFF,"wreck-south","x","width"],
  ["ore-road",IRONWHORL_QUARRY,"wreck-east","y","height"],
] as const;

test("Spirit Wreck requires all adjacent maps and has a safe login fallback",()=>{
  assert.equal(SPIRIT_OPEN,MILL_OPEN && IRON_OPEN && process.env.UPCLASS_SPIRIT_WRECK==="1");
  assert.equal(roomForMap(field.id),SPIRIT_OPEN?ROOM_SPIRIT:undefined);
  assert.equal(entryMapFor(field.id),SPIRIT_OPEN?field.id:TOWN_01.id);
  assert.equal(field.links!.length,FROST_OPEN?3:2);
});
for(const [key,other,back,axis,size] of pairs){
  test("Spirit Wreck paired gate · "+key,()=>{
    const gate=field.links!.find(g=>g.id===key)!;
    const reverse=other.links!.find(g=>g.to===field.id);
    if(!SPIRIT_OPEN){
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
