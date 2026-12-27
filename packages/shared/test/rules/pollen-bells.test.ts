import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {POLLEN_TYPES,POLLEN_ART,POLLEN_MOVES} from "../../src/data/pollen-monsters.generated.ts";
import {POLLEN_ITEMS,POLLEN_GEAR} from "../../src/data/pollen-gear.ts";
import {wildCrowdPlans} from "../../src/data/wild-crowd.ts";
import {MONSTER_TYPES} from "../../src/data/slime.ts";
import {ITEM_TYPES} from "../../src/data/items.ts";
import {SELL_PRICES,lootPrice} from "../../src/data/shop.ts";
import {pickDrop} from "../../src/rules/combat.ts";
import {rollForestQuality} from "../../src/data/meadow-quality.ts";
const catalog=JSON.parse(readFileSync(new URL("../../../../coord/pollen-bells-review/catalog.json",import.meta.url),"utf8"));
test("G6.47 · 103 existing spawns, 8 profiles and 121 exact approved rolls",()=>{
 const plans=wildCrowdPlans("pollen-bells-01");
 assert.equal(plans.length,103);assert.equal(POLLEN_TYPES.length,8);
 assert.equal(new Set(POLLEN_ART.map(a=>a.key)).size,6);
 assert.equal(POLLEN_ITEMS.length,36);let rows=0;
 for(const m of catalog.monsters)for(const p of m.profiles){
  const def=POLLEN_TYPES.find(t=>t.codexKey===m.id&&t.level===p.level)!;
  assert.ok(def);assert.equal(MONSTER_TYPES[def.typeId],def);
  assert.equal(plans.filter(q=>q.def.typeId===def.typeId).length,p.count);
  assert.equal(def.maxHp,p.hp);assert.equal(def.exp,p.exp);assert.deepEqual(def.shield,p.shield);assert.equal(def.element,p.element);
  assert.deepEqual(def.attackCycle.map(a=>a.move.beats.map(b=>b.damage)),p.damage);
  const expected=[...p.originalDrops,...p.newDrops];assert.equal(def.drops.length,expected.length);rows+=expected.length;
  let boundary=0;
  for(const [i,r] of expected.entries()){
   const drop=def.drops[i]!;assert.equal(drop.itemTypeId,r.id);assert.equal(drop.chance,r.probability);
   assert.ok(ITEM_TYPES[r.id]);assert.equal(SELL_PRICES[r.id],lootPrice(r.id,drop.pool!,r.sell)); // (G6.109)
   assert.equal(pickDrop(def.drops,()=>boundary+drop.chance/2),drop);boundary+=drop.chance;
  }
  assert.ok(Math.abs(1-boundary-p.noDropAfter)<1e-10);
  assert.equal(pickDrop(def.drops,()=>1-p.noDropAfter/2),undefined);
  assert.ok(def.attackCycle.every(a=>POLLEN_MOVES.includes(a.move)));
 }
 assert.equal(rows,121);
 for(const g of POLLEN_GEAR)for(const [r,grade,n] of [[.1,"common",0],[.7,"uncommon",1],[.95,"rare",2]] as const){
  const q=rollForestQuality(g.id,"test",()=>r)!;assert.equal(q.grade,grade);assert.equal(q.options.length,n);
 }
});
