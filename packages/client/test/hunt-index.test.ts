import { test } from "node:test";
import assert from "node:assert/strict";
import { hunts, rateText } from "../src/logic/hunt-index.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { meadowVariants } from "@upclass/shared/data/meadow-levels.ts";
import { FOREST_TYPES, STAIRS_TYPES, TOWER_TYPES, CAMP_TYPES } from "@upclass/shared/data/forest-monsters.ts";

test("G6.60 atlas groups spawn variants once, keeping levels and each source probability",()=>{
  const tables=[meadowVariants().map(x=>x.def),FOREST_TYPES,STAIRS_TYPES,TOWER_TYPES,CAMP_TYPES];
  assert.deepEqual([...hunts.values()].map(f=>[...f.range,f.items.size]),[
    [1,12,36],[10,17,42],[16,22,41],[21,27,36],[26,32,36]
  ]);
  let pairs=0;
  for(const [i,field] of [...hunts.values()].entries()){
    assert.equal(field.species.length,6);
    for(const m of field.species){
      const levels=tables[i]!.filter(t=>t.codexKey===m.codexKey);
      assert.equal(m.low,Math.min(...levels.map(l=>l.level!)));
      assert.equal(m.high,Math.max(...levels.map(l=>l.level!)));
      for(const t of levels)assert.deepEqual(t.drops,m.drops);
      for(const d of m.drops){
        assert.ok(ITEM_TYPES[d.itemTypeId]);
        const sources=field.items.get(d.itemTypeId)!.filter(s=>s.monster===m.name);
        assert.equal(sources.length,1);
        assert.equal(sources[0]!.chance,d.winnerChance??d.chance);
        pairs++;
      }
    }
  }
  assert.equal(pairs,289);
  assert.equal(rateText(0.0001),"0.01%");
  assert.equal(rateText(0.0005),"0.05%");
});
