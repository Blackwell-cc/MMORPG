import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PLUM_GEAR, PLUM_GEAR_ITEMS, PLUM_DROP_GEAR, PLUM_ROLES } from "@upclass/shared/data/plum-gear.ts";
import { PINE_GEAR } from "@upclass/shared/data/pine-gear.ts";
import { PLUM_TYPES } from "@upclass/shared/data/plum-ridge-monsters.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { rollForestQuality } from "@upclass/shared/data/meadow-quality.ts";
import { gearSets } from "@upclass/shared/rules/gear-sets.ts";
import { dropOdds, rollDrops } from "@upclass/shared/rules/combat.ts";
import { fieldDrops } from "@upclass/shared/rules/assassin-drops.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { SOUL_HUNTS } from "@upclass/shared/data/soul-gear.ts";

const roles = ["warrior", "mage", "archer", "assassin", "cleric"] as const;

test("All Lv.45 equipment stays registered; native Plum Ridge drops Warrior gear only, next to one Soul Binder piece", () => {
  assert.equal(PLUM_GEAR.length,25);
  const warriorItems = PLUM_GEAR.filter(item=>item.id.startsWith("pr-warrior-"));
  const warriorIds = new Set(warriorItems.map(item=>item.id));
  assert.equal(warriorIds.size,5);
  assert.deepEqual(new Set(Object.values(PLUM_DROP_GEAR).flat()),warriorIds);
  for (const [i,item] of PLUM_GEAR.entries()) {
    assert.ok(ITEM_TYPES[item.id]);
    assert.equal(equipmentOf(item.id)?.minLevel,45);
    assert.equal(Object.values(item.stats).reduce((a,b)=>a+b,0),Object.values(PINE_GEAR[i]!.stats).reduce<number>((a,b)=>a+b,0)+1);
    const catalogItem=PLUM_GEAR_ITEMS.find(entry=>entry.id===item.id)!;
    assert.equal(catalogItem.sources.length>0,warriorIds.has(item.id));
  }
  for (const monster of PLUM_TYPES) {
    const drops=fieldDrops("plum-ridge-01",monster);
    // (G5.243) the Soul Binder piece of this monster comes on top: the two Warrior rows below keep their full odds
    const soul=drops.filter(row=>row.itemTypeId.startsWith("sb-gear-")).map(row=>row.itemTypeId);
    assert.deepEqual(soul,[SOUL_HUNTS["plum-ridge-01/"+monster.codexKey]].filter(Boolean),monster.typeId);
    const rows=drops.filter(row=>row.pool==="equipment"&&!soul.includes(row.itemTypeId));
    assert.equal(rows.length,2);
    assert.ok(rows.every(row=>warriorIds.has(row.itemTypeId)));
    const odds=dropOdds(drops,monster.level);
    assert.ok(Math.abs(rows.reduce((sum,row)=>sum+odds.get(row.itemTypeId)!,0)-.0024)<1e-10);
    for (const row of rows) assert.ok(Math.abs(odds.get(row.itemTypeId)!-.0012)<1e-10);
    let cumulative=0;
    for (const row of drops) {
      if (row.pool==="equipment") {
        const draws=[cumulative+row.chance/2,0];
        assert.deepEqual(rollDrops(drops,()=>draws.shift()!,monster.level),[{itemTypeId:row.itemTypeId,qty:1}]);
      }
      cumulative+=row.chance;
    }
  }
});

for (const role of roles) test(`${role} equips five separate Lv.45 items and keeps them after rejoin`, async()=>{
  const dir=mkdtempSync(join(tmpdir(),"plum-gear-"));
  const open=()=>createDurableServices(join(dir,"fit.sqlite"),{sqlite:{checkpointWorker:false}});
  let s=open();
  try {
    const {playerId}=await s.save.loadOrCreatePlayer(randomUUID(),"Fit");
    const pieces=PLUM_GEAR.filter(item=>item.id.startsWith(`pr-${role}-`));
    assert.equal(pieces.length,5);
    for(const item of pieces){
      const quality=rollForestQuality(item.id,randomUUID(),()=>.95)!;
      assert.equal(quality.options.length,2);
      const [drop]=s.loot.spawnDrops({monsterId:randomUUID(),x:1,y:1,topDamagePlayerId:playerId,now:0,drops:[{itemTypeId:item.id,qty:1,x:1,y:1,quality}]});
      const got=await s.loot.pickup({requestId:randomUUID(),playerId,playerX:1,playerY:1,dropId:drop!.dropId,now:1});
      assert.ok(got.ok&&got.stack);
      const stackId=got.stack.stackId;
      const equip=(level:number,equipRole:typeof roles[number])=>s.equipment.answer({requestId:randomUUID(),playerId,kind:"equip",level,role:equipRole,stackId,dead:false});
      assert.equal((await equip(44,role)).ok,false);
      const denied=roles.find(r=>!PLUM_ROLES[item.id]!.includes(r))!;
      assert.equal((await equip(45,denied)).ok,false);
      assert.ok((await equip(45,role)).ok,item.id);
    }
    await s.save.close();s=open();
    const worn=await s.equipment.getEquipped(playerId);
    assert.deepEqual(worn.map(w=>w.itemTypeId).sort(),pieces.map(g=>g.id).sort());
    assert.ok(worn.every(w=>w.quality?.options.length===2));
    const set=gearSets(worn,"maple",role);
    assert.equal(set.active,"plum");
    assert.equal(set.counts.plum,4);
    assert.deepEqual(set.bonus,{hp:36,mp:18,break:225,guard:110});
    for(const {slot} of worn) assert.ok((await s.equipment.answer({requestId:randomUUID(),playerId,kind:"unequip",slot,level:45,role,dead:false})).ok);
    assert.equal((await s.equipment.getEquipped(playerId)).length,0);
    assert.equal((await s.save.getInventory(playerId)).length,5);
  } finally { await s.save.close();rmSync(dir,{recursive:true,force:true}); }
});
