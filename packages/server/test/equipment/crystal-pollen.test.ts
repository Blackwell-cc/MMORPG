import { WARDEN_GEAR } from "@upclass/shared/data/crystal-warden.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { POLLEN_GEAR } from "@upclass/shared/data/pollen-gear.ts";
import { CRYSTAL_GEAR } from "@upclass/shared/data/crystal-gear.generated.ts";
import { rollForestQuality } from "@upclass/shared/data/meadow-quality.ts";
import { gearSets } from "@upclass/shared/rules/gear-sets.ts";
import { createDurableServices } from "../../src/persistence/index.ts";

for(const [index,role] of (["warrior","mage","archer"] as const).entries()){
  test("G7.128 · "+role+" swaps five independent slots and retains quality after rejoin", async()=>{
    const dir=mkdtempSync(join(tmpdir(),"field-fit-"));
    const open=()=>createDurableServices(join(dir,"fit.sqlite"),{sqlite:{checkpointWorker:false}});
    let s=open();
    try{
      const {playerId}=await s.save.loadOrCreatePlayer(randomUUID(),"Fit");
      for(const gear of [CRYSTAL_GEAR,POLLEN_GEAR,WARDEN_GEAR]){
        const pieces=[...gear.slice(index*3,index*3+3),...gear.slice(9)];
        assert.equal(pieces.length,5);
        for(const [i,item] of pieces.entries()){
          const quality=rollForestQuality(item.id,randomUUID(),()=>.95)!;
          assert.equal(quality.options.length,2);
          const [drop]=s.loot.spawnDrops({monsterId:randomUUID(),x:1,y:1,topDamagePlayerId:playerId,now:0,
            drops:[{itemTypeId:item.id,qty:1,x:1,y:1,quality}]});
          const got=await s.loot.pickup({requestId:randomUUID(),playerId,playerX:1,playerY:1,dropId:drop!.dropId,now:1});
          assert.ok(got.ok&&got.stack);
          const stackId=got.stack.stackId;
          const equip=(level:number)=>s.equipment.answer({requestId:randomUUID(),playerId,kind:"equip",level,role,stackId,dead:false});
          assert.equal((await equip(item.level-1)).ok,false);
          assert.ok((await equip(item.level)).ok,item.id);
          const worn=await s.equipment.getEquipped(playerId);
          assert.deepEqual(worn.find(w=>w.slot===item.slot)?.quality,quality);
          if(gear===POLLEN_GEAR && i===3){
            assert.equal(worn.find(w=>w.slot==="legs")?.itemTypeId,"cv-explorer-trousers");
            assert.equal(gearSets(worn,"maple",role).counts.pollen,3);
          }
        }
        await s.save.close();s=open();
        const worn=await s.equipment.getEquipped(playerId);
        assert.deepEqual(worn.map(w=>w.itemTypeId).sort(),pieces.map(g=>g.id).sort());
        assert.ok(worn.every(w=>w.quality?.options.length===2));
        const set=gearSets(worn,"maple",role);
        assert.equal(set.active,gear===WARDEN_GEAR?"warden":gear===POLLEN_GEAR?"pollen":"crystal");
        assert.equal(set.counts[set.active!],4);
        assert.deepEqual(set.bonus,gear===WARDEN_GEAR?{hp:10,mp:8,break:225}:gear===POLLEN_GEAR?{hp:8,crit:35,guard:30}:{hp:8,damage:35,break:50});
      }
      for(const {slot} of await s.equipment.getEquipped(playerId))
        assert.ok((await s.equipment.answer({requestId:randomUUID(),playerId,kind:"unequip",slot,level:15,role,dead:false})).ok);
      assert.equal((await s.equipment.getEquipped(playerId)).length,0);
      assert.equal((await s.save.getInventory(playerId)).length,15);
    }finally{await s.save.close();rmSync(dir,{recursive:true,force:true});}
  });
}
