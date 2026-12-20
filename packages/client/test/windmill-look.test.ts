
import assert from "node:assert/strict";
import { test } from "node:test";
import { FOREST_GEAR } from "@upclass/shared/data/field-catalog.ts";
import { MILL_GEAR } from "@upclass/shared/data/windmill.generated.ts";
import { fieldCodes, lookBits } from "../src/logic/warrior-look.ts";
import { FOREST_HAND_FITS } from "../src/art/world/hollowwood-hands.ts";

test("Windmill clothes and hands coexist with legacy pieces without aliasing",()=>{
  for(const item of MILL_GEAR){
    if(item.kind)assert.equal(FOREST_HAND_FITS[item.id]?.kind,item.kind);
    const loadout:Record<string,string>={head:"wb-diadem",body:"wb-coat",legs:"wb-legs","right-hand":"wb-staff","left-hand":"wb-book"};
    for(const other of [...FOREST_GEAR,undefined]){
      const mix={...loadout,[item.slot]:item.id};
      if(other)mix[other.slot]=other.id;
      else delete mix[item.slot];
      const bits=lookBits(mix);
      const ids=FOREST_GEAR.filter((_,j)=>fieldCodes[j]!.matches(bits)).map(x=>x.id);
      assert.deepEqual(ids.sort(),Object.values(mix).sort());
    }
  }
});
