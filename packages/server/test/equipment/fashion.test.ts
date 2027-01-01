import { test } from "node:test";
import assert from "node:assert/strict";
import { FASHION_ITEMS, DEFAULT_FASHION, fashionGear, fashionToggle, readFashion, cleanFashion } from "@upclass/shared/fashion.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { activeGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { bagKindOf } from "@upclass/shared/bag-layout.ts";
import { forgeStat } from "@upclass/shared/data/forge.ts";
import { itemWeightOf } from "@upclass/shared/rules/bag-weight.ts";
import { tempSaves } from "../persistence/temp-save.ts";
import { DatabaseSync } from "node:sqlite";

test("G7.163 fashion equipment uses regular atomic equip/unequip, persists visual settings, and hiding does not change bonuses", async t=>{
  const f=tempSaves(t);let s=f.open({sqlite:{checkpointWorker:false}});
  const playerId=(await s.save.loadOrCreatePlayer("fashion-qa","FashionQA")).playerId;
  const outsider=(await s.save.loadOrCreatePlayer("fashion-other","Other")).playerId;
  const db=new DatabaseSync(f.file);
  try{
    for(const item of FASHION_ITEMS){
      assert.ok(ITEM_TYPES[item.id]);
      assert.equal(bagKindOf(item.id),"fashion");
      assert.ok(itemWeightOf(item.id)!>0);
      assert.equal(forgeStat(item.id),undefined);
      db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,?,?)").run(item.id,playerId,item.id,1,Date.now());
      const action={kind:"equip" as const,requestId:"eq-"+item.id,playerId,stackId:item.id,role:"warrior" as const,level:20,dead:false};
      assert.equal((await s.equipment.answer(action)).ok,true);
      assert.equal((await s.equipment.answer(action)).ok,true);
    }
  } finally {db.close();}
  const worn=await s.equipment.getEquipped(playerId);
  assert.equal(worn.length,new Set(FASHION_ITEMS.map(i=>i.slot)).size);
  assert.equal(activeGearTotals(worn,"warrior").stats.agi,1);
  assert.equal((await s.save.getInventory(playerId)).filter(x=>x.itemTypeId.startsWith("fashion.")).length+worn.length,FASHION_ITEMS.length);
  const settings={enabled:true,preset:1 as const,hidden:1};
  assert.deepEqual(s.fashion!.write(playerId,settings),settings);
  assert.equal(s.fashion!.write(playerId,{enabled:true,preset:99,hidden:0}),undefined);
  for(const preset of [2,3]) assert.equal(s.fashion!.write(playerId,{enabled:true,preset,hidden:0}),undefined);
  const old=new DatabaseSync(f.file);
  old.prepare("UPDATE player_fashion SET settings=? WHERE player_id=?").run(JSON.stringify({...settings,preset:3}),playerId);
  old.close();
  assert.deepEqual(s.fashion!.read(outsider),DEFAULT_FASHION);
  await s.save.close();
  s=f.open({sqlite:{checkpointWorker:false}});
  assert.deepEqual(s.fashion!.read(playerId),settings);
  const restored=await s.equipment.getEquipped(playerId);
  assert.equal(restored.length,worn.length);
  assert.equal(activeGearTotals(restored,"warrior").stats.agi,1);
  assert.equal((await s.equipment.answer({kind:"unequip",requestId:"take-off",playerId,slot:"fashion-body",role:"warrior",level:20,dead:false})).ok,true);
  assert.equal(activeGearTotals(await s.equipment.getEquipped(playerId),"warrior").stats.agi,0);
  assert.ok((await s.save.getInventory(playerId)).some(x=>x.itemTypeId==="fashion.traveler-outfit"));
});
test("G7.163 visual settings keep real weapons and stats while toggling individual layers",()=>{
  const gear:Partial<Record<string,string>>={head:"hat.leather-cap",body:"top.novice-b-shirt",legs:"bottom.novice-b-pants","right-hand":"weapon.starter-sword","fashion-head":"fashion.traveler-cap","fashion-body":"fashion.traveler-outfit"};
  const out=fashionGear(gear,DEFAULT_FASHION,"warrior");
  assert.equal(out.head,"hat.training-cap");
  assert.equal(out.body,"top.traveler-outfit");
  assert.equal(out["right-hand"],gear["right-hand"]);
  const hidden=fashionGear(gear,fashionToggle(DEFAULT_FASHION,"fashion-head"),"warrior");
  assert.equal(hidden.head,gear.head);
  assert.equal(hidden.body,out.body);
  assert.equal(fashionGear(gear,{...DEFAULT_FASHION,enabled:false},"warrior").body,gear.body);
  assert.equal(gear.body,"top.novice-b-shirt");
  assert.deepEqual(readFashion("garbage"),DEFAULT_FASHION);
  assert.equal(cleanFashion({enabled:true,preset:1,hidden:16}),undefined);
  for(const preset of [1,2,3] as const){
    if(preset>1){
      assert.equal(cleanFashion({enabled:true,preset,hidden:0}),undefined);
      assert.deepEqual(readFashion({enabled:false,preset,hidden:3}),{enabled:false,preset:1,hidden:3});
    }
    const look=fashionGear({"right-hand":"weapon.starter-sword"},{enabled:true,preset,hidden:0},"warrior");
    assert.equal(look["right-hand"],"weapon.starter-sword");
    assert.equal((look as Record<string,string>).body,"top.tracker-outfit");
  }
});

