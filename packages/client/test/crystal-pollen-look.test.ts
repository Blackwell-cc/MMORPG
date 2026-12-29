import { WARDEN_GEAR } from "@upclass/shared/data/crystal-warden.ts";
import {test} from "node:test";
import assert from "node:assert/strict";
import {FOREST_GEAR} from "@upclass/shared/data/field-catalog.ts";
import {CRYSTAL_GEAR} from "@upclass/shared/data/crystal-gear.generated.ts";
import {POLLEN_GEAR} from "@upclass/shared/data/pollen-gear.ts";
import {activeEquipment} from "@upclass/shared/data/equipment.ts";
import {fieldCodes,lookBits} from "../src/logic/warrior-look.ts";
import {FOREST_HAND_FITS} from "../src/art/world/hollowwood-hands.ts";

for(const role of ["warrior","mage","archer"] as const){
  test("G7.128 · "+role+" · crystal, warden, pollen and empty slots encode independently",()=>{
    const kits=[CRYSTAL_GEAR,POLLEN_GEAR,WARDEN_GEAR].map(items=>{
      const mine=items.filter(g=>activeEquipment(g.slot,g.id,role));
      assert.equal(mine.length,5);
      for(const g of mine)if(g.kind && g.kind!=="quiver")assert.equal(FOREST_HAND_FITS[g.id]?.kind,g.kind);
      return Object.fromEntries(mine.map(g=>[g.slot,g.id]));
    });
    const slots=["head","body","legs","right-hand","left-hand"];
    const seen=new Set<number>();
    for(let n=0;n<4**slots.length;n++){
      const worn:Record<string,string>={};
      for(const [i,slot] of slots.entries()){
        const kit=kits[Math.floor(n/4**i)%4];
        if(kit)worn[slot]=kit[slot]!;
      }
      const bits=lookBits(worn);
      assert.ok(Number.isSafeInteger(bits));
      seen.add(bits);
      const decoded=FOREST_GEAR.filter((_,j)=>fieldCodes[j]!.matches(bits)).map(g=>g.id);
      assert.deepEqual(decoded.sort(),Object.values(worn).sort());
    }
    assert.equal(seen.size,1024);
  });
}
