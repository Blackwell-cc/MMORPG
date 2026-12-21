import assert from "node:assert/strict";
import {test} from "node:test";
import {EMBERCLIFF_FLATS as field,THUNDER_PLATEAU,TOWN_01} from "@upclass/shared/data/maps.ts";
import {EMBER_OPEN,THUNDER_OPEN} from "@upclass/shared/data/west-access.ts";
import {ROOM_EMBER,roomForMap} from "@upclass/shared/data/world.ts";
import {entryMapFor} from "../../src/world/entry.ts";
import {checkLinks,arrivalPoint,LinkWatcher} from "../../src/world/links.ts";
import {TransferDesk} from "../../src/world/transfer-desk.ts";

test("Embercliff gate only opens with Thunder Plateau; reserve approaches stay visually open",()=>{
  assert.equal(EMBER_OPEN, THUNDER_OPEN&&process.env.UPCLASS_EMBERCLIFF_FLATS==="1");
  assert.equal(roomForMap(field.id),EMBER_OPEN?ROOM_EMBER:undefined);
  assert.equal(entryMapFor(field.id),EMBER_OPEN?field.id:TOWN_01.id);
  assert.equal(field.links!.length,4);
  for (const gate of field.links!.filter(g=>g.id!=="thunder-east")) {
    assert.equal(gate.to,null);
    assert.equal(checkLinks(gate,field),null);
  }
  const gate=field.links!.find(g=>g.id==="thunder-east")!;
  const reverse=THUNDER_PLATEAU.links!.find(g=>g.id==="ember-west");
  if(!EMBER_OPEN){assert.equal(gate.to,null);assert.equal(reverse,undefined);return;}
  assert(reverse);
  assert.equal(reverse.to,field.id);assert.equal(gate.to,THUNDER_PLATEAU.id);
  assert(Math.abs(gate.y/field.height-reverse.y/THUNDER_PLATEAU.height)<.01);
  assert(gate.x>gate.arrive.x+gate.radius);assert(reverse.x<reverse.arrive.x-reverse.radius);
  for(const [from,g,to,r] of [[field,gate,THUNDER_PLATEAU,reverse],[THUNDER_PLATEAU,reverse,field,gate]] as const){
    const watcher=new LinkWatcher(from.id,from,new TransferDesk());
    watcher.arm("visitor",g.arrive);assert.equal(watcher.update("visitor",g.arrive,100),null);
    assert.equal(watcher.update("visitor",g,150)?.toMapId,to.id);
    assert.deepEqual(arrivalPoint(to,from.id),r.arrive);
  }
});
