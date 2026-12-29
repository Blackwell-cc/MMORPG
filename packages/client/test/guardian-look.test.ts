import {readFileSync} from "node:fs";
import {forestFitUrl} from "../src/art/world/hollowwood-fit.ts";
import {heldForestItem} from "../src/art/world/hollowwood-hands.ts";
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

test("Guardian V3: separate wearable cuts, one grip and a projected casting origin",()=>{
  for(const [part,w,h] of [
    ["crown",284,116],["cuirass",208,313],["staff",264,576],["sword",330,190],["dagger",115,100],
  ] as const){
    const id="guardian-"+part;
    const path=forestFitUrl(id)!;
    assert.equal(path,"/art/guardian/worn/"+id+".png");
    const png=readFileSync(new URL("../public"+path,import.meta.url));
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[w,h]);
    if(part==="crown"||part==="cuirass")continue;
    const painter=heldForestItem(id,{} as HTMLImageElement);
    if(part==="dagger"){
      assert.equal(typeof painter.dagger,"function");
      assert.ok(!painter.paintedGrip);
    }else assert.ok(painter.paintedGrip);
    if(part==="staff"){
      const j={x:0,y:0,a:0};
      const pose={right:{hand:j,elbow:j,shoulder:j}};
      const gem=painter.focus!(pose);
      assert.ok(gem.y < -125 && gem.y > -150);
      assert.equal(painter.focus!({...pose,projection:0.5}).y,gem.y/2);
    }
  }
});
