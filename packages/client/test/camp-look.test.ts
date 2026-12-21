import {forestIcons} from "../src/art/ui/forest-icons.ts";

import assert from "node:assert/strict";
import { test } from "node:test";
import { FOREST_GEAR } from "@upclass/shared/data/field-catalog.ts";
import { CAMP_GEAR } from "@upclass/shared/data/camp.generated.ts";
import { fieldCodes, lookBits } from "../src/logic/warrior-look.ts";
import { FOREST_HAND_FITS } from "../src/art/world/hollowwood-hands.ts";

test("Caravan clothes and hands coexist with legacy pieces without aliasing",()=>{
  for(const item of CAMP_GEAR){
    if(item.kind==="quiver")assert.ok(forestIcons[item.id]);
    else if(item.kind)assert.equal(FOREST_HAND_FITS[item.id]?.kind,item.kind);
    const loadout:Record<string,string>={head:"cc-diadem",body:"cc-coat",legs:"cc-legs","right-hand":"cc-staff","left-hand":"cc-book"};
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
