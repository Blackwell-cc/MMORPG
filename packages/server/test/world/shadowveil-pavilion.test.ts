import assert from "node:assert/strict";
import {test} from "node:test";
import {SHADOWVEIL_PAVILION as field,FROSTGLASS_BASIN,TOWN_01} from "@upclass/shared/data/maps.ts";
import {SHADOW_OPEN,FROST_OPEN,WINTERSTORM_OPEN} from "@upclass/shared/data/west-access.ts";
import {ROOM_SHADOW,roomForMap} from "@upclass/shared/data/world.ts";
import {entryMapFor} from "../../src/world/entry.ts";
import {checkLinks,arrivalPoint,LinkWatcher} from "../../src/world/links.ts";
import {TransferDesk} from "../../src/world/transfer-desk.ts";

test("Shadowveil is gated by Frostglass and only enabled reciprocal paths link",()=>{
  assert.equal(SHADOW_OPEN, FROST_OPEN&&process.env.UPCLASS_SHADOWVEIL_PAVILION==="1");
  assert.equal(roomForMap(field.id),SHADOW_OPEN?ROOM_SHADOW:undefined);
  assert.equal(entryMapFor(field.id),SHADOW_OPEN?field.id:TOWN_01.id);
  assert.equal(field.links!.length,4);
  for (const gate of field.links!.filter(g=>g.id!=="frost-south" && !(WINTERSTORM_OPEN && g.id==="north-trail"))) {
    assert.equal(gate.to,null);
    assert.equal(checkLinks(gate,field),null);
  }
  const gate=field.links!.find(g=>g.id==="frost-south")!;
  const reverse=FROSTGLASS_BASIN.links!.find(g=>g.id==="shadow-north");
  if(!SHADOW_OPEN){assert.equal(gate.to,null);assert.equal(reverse,undefined);return;}
  assert(reverse);
  assert.equal(reverse.to,field.id);assert.equal(gate.to,FROSTGLASS_BASIN.id);
  assert(Math.abs(gate.x/field.width-reverse.x/FROSTGLASS_BASIN.width)<.01);
  assert(gate.y>gate.arrive.y+gate.radius);assert(reverse.y<reverse.arrive.y-reverse.radius);
  for(const [from,g,to,r] of [[field,gate,FROSTGLASS_BASIN,reverse],[FROSTGLASS_BASIN,reverse,field,gate]] as const){
    const w=new LinkWatcher(from.id,from,new TransferDesk());
    w.arm("visitor",g.arrive);assert.equal(w.update("visitor",g.arrive,100),null);
    assert.equal(w.update("visitor",g,150)?.toMapId,to.id);
    assert.deepEqual(arrivalPoint(to,from.id),r.arrive);
  }
});
