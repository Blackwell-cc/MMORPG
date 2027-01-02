import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { rollAccessoryQuality, rollForestQuality } from "@upclass/shared/data/meadow-quality.ts";
import { gearSets } from "@upclass/shared/rules/gear-sets.ts";
import { createDurableServices } from "../../src/persistence/index.ts";

import { RING_GEAR,RING_ROLES,RING_SETS } from "@upclass/shared/data/moon-storm-gear.ts";

const roles = ["warrior", "mage", "archer", "assassin", "cleric"] as const;

// Isolated SQLite proof for each released outfit. No live characters or accounts.
for(const setId of ["eclipse","stormseal","coilguard","spiritguide","rimelion","jadeseal"] as const)
for(const role of roles){
 const frost=setId==="rimelion";
 if(setId==="jadeseal"&&role!=="cleric")continue;
 if(frost&&role!=="warrior")continue;
 if(setId==="spiritguide"&&role!=="mage")continue;
 if(setId==="coilguard"&&role!=="warrior"&&role!=="cleric")continue;
 const level=setId==="coilguard"?40:45;
 if(setId==="stormseal"&&role!=="archer"&&role!=="assassin")continue;
 test(setId+" • "+role+" keeps both hands and rolled stats on rejoin",async()=>{
  const dir=mkdtempSync(join(tmpdir(),"ring-gear-"));
  const open=()=>createDurableServices(join(dir,"fit.sqlite"),{sqlite:{checkpointWorker:false}});
  let s=open();
  try {
    const {playerId}=await s.save.loadOrCreatePlayer(randomUUID(),"Fit");
    const pieces:{id:string}[]=RING_GEAR.filter(item=>item.id.includes(frost?"fg-warrior-":setId==="jadeseal"?"jc-seal45-":setId==="spiritguide"?"sw-mage-":setId==="coilguard"?`iq-${role}-`:`-${setId}-${role}-`));
    assert.equal(pieces.length,5);
    if(frost)pieces.push({id:"acc-frost-salt"});
    for(const item of pieces){
      const accessory=item.id==="acc-frost-salt";
      const quality=(accessory?rollAccessoryQuality:rollForestQuality)(item.id,randomUUID(),()=>frost?.995:.95)!;
      assert.equal(quality.options.length,frost?3:2);
      const [drop]=s.loot.spawnDrops({monsterId:randomUUID(),x:1,y:1,topDamagePlayerId:playerId,now:0,drops:[{itemTypeId:item.id,qty:1,x:1,y:1,quality}]});
      const got=await s.loot.pickup({requestId:randomUUID(),playerId,playerX:1,playerY:1,dropId:drop!.dropId,now:1});
      assert.ok(got.ok&&got.stack);
      const stackId=got.stack.stackId;
      const equip=(level:number,equipRole:typeof roles[number])=>s.equipment.answer({requestId:randomUUID(),playerId,kind:"equip",level,role:equipRole,stackId,dead:false});
      assert.equal((await equip(level-1,role)).ok,false);
      if(!accessory){
      const denied=roles.find(r=>!RING_ROLES[item.id]!.includes(r))!;
      assert.equal((await equip(level,denied)).ok,false);
      }
      assert.ok((await equip(level,role)).ok,item.id);
    }
    await s.save.close();s=open();
    const worn=await s.equipment.getEquipped(playerId);
    assert.deepEqual(worn.map(w=>w.itemTypeId).sort(),pieces.map(g=>g.id).sort());
    assert.ok(worn.every(w=>w.quality?.options.length===(frost?3:2)&&(!frost||w.quality.grade==="legendary")));
    const set=gearSets(worn,"maple",role);
    assert.equal(set.active,setId);
    assert.equal(set.counts[setId],frost?6:4);
    assert.deepEqual(set.bonus,frost?{hp:50,mp:8,break:175,guard:150,damage:75}:Object.assign({},...RING_SETS[setId].tiers.map(t=>t.bonus)));
    for(const {slot} of worn) assert.ok((await s.equipment.answer({requestId:randomUUID(),playerId,kind:"unequip",slot,level,role,dead:false})).ok);
    assert.equal((await s.equipment.getEquipped(playerId)).length,0);
    assert.equal((await s.save.getInventory(playerId)).length,pieces.length);
  } finally { await s.save.close();rmSync(dir,{recursive:true,force:true}); }
});
}
