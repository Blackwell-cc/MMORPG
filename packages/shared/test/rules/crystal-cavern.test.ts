import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CRYSTAL_TYPES } from "../../src/data/crystal-monsters.generated.ts";
import { CRYSTAL_GEAR } from "../../src/data/crystal-gear.generated.ts";
import { wildCrowdPlans } from "../../src/data/wild-crowd.ts";
import { ITEM_TYPES } from "../../src/data/items.ts";
import { SELL_PRICES, lootPrice } from "../../src/data/shop.ts";
import { pickDrop } from "../../src/rules/combat.ts";
import { gearSets } from "../../src/rules/gear-sets.ts";
import { rollForestQuality } from "../../src/data/meadow-quality.ts";

const approved = JSON.parse(readFileSync(new URL("../../../../coord/crystal-cavern-review/v3/equipment/catalog.json", import.meta.url), "utf8"));

test("G6.103 all approved Crystal Cavern populations, drop weights, prices and empty rolls match runtime", () => {
  const plans=wildCrowdPlans("crystal-cavern-01");
  assert.equal(plans.length,126);
  assert.equal(CRYSTAL_TYPES.length,6);
  // (G6.111) monsters were re-placed to fill the map: every one is still a cavern creature, and each creature keeps roughly its approved share
  assert.ok(plans.every(p=>CRYSTAL_TYPES.some(t=>t.typeId===p.def.typeId)));
  const approvedTotal=approved.creatures.reduce((n:number,c:{count:number})=>n+c.count,0);
  for(const creature of approved.creatures){
    const def=CRYSTAL_TYPES.find(type=>type.codexKey===creature.id)!;
    assert.ok(def);
    const share:number=(plans.filter(p=>p.def.typeId===def.typeId).length/plans.length)/(creature.count/approvedTotal);
    assert.ok(share>=0.5&&share<=1.5,`${creature.id} ${share.toFixed(2)} of its approved share`);
    assert.equal(def.level,creature.level);
    const rows=[...creature.original,...creature.newGear];
    assert.equal(def.drops.length,rows.length);
    let boundary=0;
    for(const [index,row] of rows.entries()){
      const drop=def.drops[index]!;
      assert.equal(drop.itemTypeId,row.itemTypeId);
      assert.equal(drop.chance,row.probability);
      assert.ok(ITEM_TYPES[row.itemTypeId]);
      assert.equal(SELL_PRICES[row.itemTypeId],lootPrice(row.itemTypeId,drop.pool!,row.sell)); // (G6.109)
      assert.equal(pickDrop(def.drops,()=>boundary+drop.chance/2),drop); // (G6.109) ตาราง Codex ก่อนลดอัตรา
      boundary+=drop.chance;
    }
    assert.ok(Math.abs(1-boundary-creature.noDrop)<1e-10);
    assert.equal(pickDrop(def.drops,()=>1-creature.noDrop/2),undefined);
  }
});
test("G6.103 each Crystal Explorer piece can roll all grades; matching hand slots count once",()=>{
  for(const gear of CRYSTAL_GEAR){
    assert.equal(gear.level,10);
    for(const [roll,grade,count] of [[0.1,"common",0],[0.7,"uncommon",1],[0.95,"rare",2]] as const){
      const quality=rollForestQuality(gear.id,"test",()=>roll)!;
      assert.equal(quality.grade,grade);
      assert.equal(quality.options.length,count);
    }
  }
  for(const role of ["warrior","mage","archer"] as const){
    const worn=approved.items.filter((i:{role:string})=>i.role===role||i.role==="all"||i.role==="shared").map((i:{slot:string,id:string})=>({slot:i.slot,itemTypeId:i.id}));
    const set=gearSets(worn,"crystal",role);
    assert.equal(set.active,"crystal");
    assert.equal(set.counts.crystal,4);
    assert.deepEqual(set.bonus,{hp:8,damage:35,break:50});
  }
});
