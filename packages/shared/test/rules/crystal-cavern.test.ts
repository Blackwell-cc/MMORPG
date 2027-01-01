import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CRYSTAL_TYPES } from "../../src/data/crystal-monsters.generated.ts";
import { WARDEN_GEAR, WARDEN_ITEMS } from "../../src/data/crystal-warden.ts";
import { CRYSTAL_GEAR, CRYSTAL_ITEMS } from "../../src/data/crystal-gear.generated.ts";
import { wildCrowdPlans } from "../../src/data/wild-crowd.ts";
import { equipmentOf } from "../../src/data/equipment.ts";
import { ITEM, ITEM_TYPES } from "../../src/data/items.ts";
import { SELL_PRICES, lootPrice } from "../../src/data/shop.ts";
import { dropOdds, pickDrop } from "../../src/rules/combat.ts";
import { gearSets } from "../../src/rules/gear-sets.ts";
import { rollForestQuality } from "../../src/data/meadow-quality.ts";

const approved = JSON.parse(readFileSync(new URL("../../../../coord/crystal-cavern-review/v3/equipment/catalog.json", import.meta.url), "utf8"));

const kit = JSON.parse(readFileSync(new URL("../../../../coord/crystal-15-art/catalog.json", import.meta.url),"utf8"));
test("G6.103 cave levels, local prices and approved drops across all 126 spawns",()=>{
  const plans=wildCrowdPlans("crystal-cavern-01");
  assert.equal(plans.length,126);
  assert.equal(new Set(plans.map(p=>p.id)).size,126);
  assert.equal(CRYSTAL_TYPES.length,18);
  assert.deepEqual(CRYSTAL_TYPES.map(t=>plans.filter(p=>p.def.typeId===t.typeId).length),
    [6,5,3,4,4,3,14,13,12,3,3,7,6,6,4,9,12,12]);
  assert.deepEqual(CRYSTAL_TYPES.map(t=>t.level),[10,11,12,11,12,13,12,13,14,13,14,15,14,15,16,15,16,17]);
  assert.deepEqual(CRYSTAL_ITEMS.slice(0,24).map(i=>i.sell),
    [7,4,12,60,7,5,14,70,8,6,16,85,9,6,18,100,10,7,21,120,11,8,24,140]);
  for(const item of [...CRYSTAL_ITEMS,...WARDEN_ITEMS]){
    assert.equal(SELL_PRICES[item.id],lootPrice(item.id,item.pool,item.sell));
  }
  for(const def of CRYSTAL_TYPES){
    const creature=approved.creatures.find((c:{id:string})=>c.id===def.codexKey);
    const rows=[...creature.original,...creature.newGear];
    assert.deepEqual(def.drops.slice(0,rows.length).map(d=>[d.itemTypeId,d.chance]),
      rows.map(r=>[r.itemTypeId,r.probability]));
    const extra=def.drops.slice(rows.length);
    const expected=kit.items.filter((g:{source:string[]})=>def.level!>=15 && g.source.includes(def.name));
    assert.deepEqual(extra.map(d=>[ITEM_TYPES[d.itemTypeId]!.name,d.chance]),
      expected.map((g:{name:string;rate:number})=>[g.name,Number((g.rate/100).toFixed(6))]));
    const odds=dropOdds(def.drops,def.level);
    let boundary=0,gear=0;
    for(const d of def.drops){
      assert.ok(ITEM_TYPES[d.itemTypeId]);
      assert.equal(pickDrop(def.drops,()=>boundary+d.chance/2),d);
      assert.ok(odds.get(d.itemTypeId)!>0);
      if(d.pool==="mapRare")assert.equal(odds.get(d.itemTypeId),d.chance);
      if(equipmentOf(d.itemTypeId) && d.itemTypeId!==ITEM.amberRing)gear+=odds.get(d.itemTypeId)!;
      boundary+=d.chance;
    }
    assert.ok(gear<=1/220+1e-10); // แหวนอำพันสวมได้ (G7.14) แต่เป็นของหายากของแมพ อยู่นอกเพดานอุปกรณ์ โอกาสเท่าเดิม
    assert.ok(boundary<1);
    assert.equal(pickDrop(def.drops,()=>(1+boundary)/2),undefined);
  }
});
test("G6.103 Warden gear stays distinct from Explorer and both hands count once",()=>{
  assert.equal(WARDEN_GEAR.length,11);
  const worn=WARDEN_GEAR.map(g=>({slot:g.slot,itemTypeId:g.id}));
  assert.equal(gearSets(worn.slice(1,3)).active,null);
  // (G7.193) เริ่มที่ 3 ส่วน มือนับครั้งเดียว · เสื้อของเซ็ตอื่นไม่นับ
  const part=(slot:string)=>worn.find(w=>w.slot===slot)!;
  const three=[part("right-hand"),part("left-hand"),part("head"),part("legs")];
  assert.equal(gearSets(three.slice(0,3)).active,null);
  assert.deepEqual(gearSets(three).bonus,{hp:10,mp:8});
  assert.deepEqual(gearSets([...three,{slot:"body",itemTypeId:"cv-explorer-jacket"}]).bonus,{hp:10,mp:8});
  for(const g of WARDEN_GEAR){
    assert.equal(g.level,15);
    for(const [roll,grade,n] of [[.1,"common",0],[.7,"uncommon",1],[.95,"rare",2]] as const){
      const q=rollForestQuality(g.id,"test",()=>roll)!;
      assert.equal(q.grade,grade);
      assert.equal(q.options.length,n);
    }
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
