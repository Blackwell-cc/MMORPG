import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {FURNACE_GEAR,FURNACE_ITEMS} from "@upclass/shared/data/furnace-gear.ts";
import {activeEquipment} from "@upclass/shared/data/equipment.ts";
import {rollAccessoryQuality,rollForestQuality} from "@upclass/shared/data/meadow-quality.ts";
import {gearSets} from "@upclass/shared/rules/gear-sets.ts";
import {activeGearTotals} from "@upclass/shared/rules/gear-stats.ts";
import {lookBits,fieldCodes,FOREST_GEAR} from "../src/logic/warrior-look.ts";
import {forestIcons} from "../src/art/ui/forest-icons.ts";

test("G6.143 • each body, hand and accessory matches the accepted watchtower item",()=>{
  const {items}=JSON.parse(readFileSync(new URL("../../../previews/watchtower-loot/loot.json",import.meta.url),"utf8"));
  for(const row of FURNACE_GEAR){
    const ref=items.find((i:{id:string})=>i.id===row.id);
    const item=FURNACE_ITEMS.find(i=>i.id===row.id)!;
    assert.equal(item.name,ref.name);assert.equal(item.sell,ref.sell);
    assert.deepEqual(row.bonus,ref.bonus);
    assert.deepEqual(Object.fromEntries(Object.entries(row.stats).filter(([,v])=>v)),ref.stats);
    assert.equal(row.level,35);
    assert.equal(readFileSync(new URL(forestIcons[row.id]!)).readUInt32BE(16),256);
  }
  for(const role of ["warrior","mage","archer","assassin","cleric"] as const){
    const pieces=FURNACE_GEAR.filter(i=>activeEquipment(i.slot,i.id,role));
    assert.equal(pieces.length,6);
    const worn=pieces.map(i=>({itemTypeId:i.id,slot:i.slot,quality:rollAccessoryQuality(i.id,i.id,()=>0)??rollForestQuality(i.id,i.id,()=>0)}));
    assert.equal(new Set(worn.map(i=>i.slot)).size,6);
    assert(worn.every(i=>i.quality?.grade==="common"));
    const totals=activeGearTotals(worn,role);
    assert.equal(totals.breakWindowPct,6);
    assert.deepEqual(totals.bonus,{guard:100,break:300,damage:200});
    for(const omit of [undefined,...pieces]){
      const keep=worn.filter(i=>i.slot!==omit?.slot);
      // (G7.193) แหวนนับเป็นส่วนที่ 5 · มือรองไม่อยู่ในเซ็ตนี้
      const n=omit && omit.slot!=="left-hand"?4:5;
      assert.equal(gearSets(keep).counts.furnace,n);
      const bits=lookBits(Object.fromEntries(keep.map(i=>[i.slot,i.itemTypeId])));
      assert(Number.isSafeInteger(bits));
      assert.deepEqual(FOREST_GEAR.filter((_,j)=>fieldCodes[j]!.matches(bits)).map(i=>i.id).sort(),
        keep.filter(i=>i.slot!=="accessory-1").map(i=>i.itemTypeId).sort());
    }
  }
});
