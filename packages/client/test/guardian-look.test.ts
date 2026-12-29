import {test} from "node:test";
import assert from "node:assert/strict";
import {FOREST_GEAR} from "@upclass/shared/data/field-catalog.ts";
import {fieldCodes,guardianStaffOn,lookBits} from "../src/logic/warrior-look.ts";

test("Guardian V2: each piece changes only its own rig slot, including both caster books",()=>{
  for(const weapon of ["sword","staff","bow","dagger"]){
    const ids=["guardian-crown","guardian-cuirass","guardian-legs","guardian-"+weapon];
    for (const off of weapon==="staff"?["hw-slate-book","hw-mossring-book"]:[undefined]){
      const parts=FOREST_GEAR.filter(g=>ids.includes(g.id)||g.id===off);
      assert.equal(parts.length,off?5:4);
      for(const omit of [undefined,...parts]){
        const worn=parts.filter(g=>g!==omit);
        const bits=lookBits(Object.fromEntries(worn.map(g=>[g.slot,g.id])));
        assert.ok(Number.isSafeInteger(bits));
        assert.deepEqual(FOREST_GEAR.filter((_,i)=>fieldCodes[i]!.matches(bits)),worn);
        assert.equal(guardianStaffOn(bits),weapon==="staff"&&omit?.slot!=="right-hand");
      }
    }
  }
});
