import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ITEM } from "@upclass/shared/data/items.ts";
import { MEADOW_DROPS } from "@upclass/shared/data/youngleaf.ts";
import { SELL_PRICES } from "@upclass/shared/data/shop.ts";
import { BAG_MAX_STACKS } from "@upclass/shared/data/bag-cap.ts";
import { EQUIPMENT, handsAllowCast } from "@upclass/shared/data/equipment.ts";
import { meadowLevel,rollMeadowQuality } from "@upclass/shared/data/meadow-quality.ts";
import { activeGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { createDurableServices } from "../../src/persistence/index.ts";

const design=JSON.parse(readFileSync(new URL("../../../../coord/meadow-class-kit/proposal.json",import.meta.url),"utf8"));
test("G7.91 final rates match all approved winners, including ring and no drop",()=>{
  for(const [key,rows] of Object.entries(MEADOW_DROPS)){
    const plan=design.tables[key];
    let left=1;
    assert.equal(rows.length,plan.ordered.length);
    for(const r of [...rows].sort((a,b)=>a.chance-b.chance)){
      const expected=plan.ordered.find((x:{id:string})=>x.id===r.itemTypeId).final;
      assert.ok(Math.abs(r.chance*left-expected)<1e-10,key+" "+r.itemTypeId);
      left*=1-r.chance;
    }
    assert.ok(Math.abs(left-plan.none)<1e-10);
  }
});

test("G7.91 pickup, class/level restrictions, active stats, secondary and rejoin",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"meadow791-")),open=()=>createDurableServices(join(dir,"test.sqlite"),{sqlite:{checkpointWorker:false}});
 let s=open();
 try {
   for(const item of design.items){
     const {playerId}=await s.save.loadOrCreatePlayer(randomUUID(),"Kit");
     assert.equal(meadowLevel(item.id),10);
     assert.equal(SELL_PRICES[item.id],item.sell);
     const quality=rollMeadowQuality(item.id,randomUUID(),()=>.95)!;
     assert.equal(quality.grade,"rare");
     assert.equal(new Set(quality.options.map(o=>o.id)).size,2);
     const [drop]=s.loot.spawnDrops({monsterId:randomUUID(),x:1,y:1,topDamagePlayerId:playerId,now:0,drops:[{itemTypeId:item.id,qty:1,x:1,y:1,quality}]});
     const req={requestId:randomUUID(),playerId,playerX:1,playerY:1,dropId:drop!.dropId,now:1};
     const got=await s.loot.pickup(req);
     assert.ok(got.ok&&got.stack);
     assert.deepEqual(await s.loot.pickup(req),got);
     const stackId=got.stack.stackId;
     const equip=(role:"warrior"|"mage"|"archer"|"novice",level=10)=>s.equipment.answer({requestId:randomUUID(),playerId,kind:"equip",level,role,stackId,dead:false});
     for(const role of ["novice","warrior","mage","archer"] as const)
       if(role!==item.role)assert.equal((await equip(role)).ok,false);
     assert.equal((await equip(item.role,9)).ok,false);
     assert.ok((await equip(item.role)).ok);
     await s.save.close();s=open();
     const worn=await s.equipment.getEquipped(playerId);
     assert.equal(worn.length,1);
     assert.equal(worn[0]!.slot,item.slot);
     assert.deepEqual(worn[0]!.quality,quality);
     const totals=activeGearTotals(worn,item.role);
     for(const [id,v] of Object.entries(item.stats))assert.equal(Reflect.get(totals.stats,id),v);
     for(const [id,v] of Object.entries(item.bonus))assert.equal(Reflect.get(totals,id),Number(v)+(Reflect.get(totals.bonus!,id)??0));
     assert.deepEqual(activeGearTotals(worn,"novice"),activeGearTotals([],"novice"));
   }
   assert.ok(handsAllowCast({archerTrial:true},new Map([["right-hand",ITEM.acornBow],["left-hand",ITEM.oakQuiver]])));
 }finally{await s.save.close();rmSync(dir,{recursive:true,force:true})}
});

test("G7.91 v12 bow migration is repeatable, even with a full bag or blocked destination",async()=>{
 const dir=mkdtempSync(join(tmpdir(),"legacy791-")),file=join(dir,"test.sqlite");
 const s=createDurableServices(file,{sqlite:{checkpointWorker:false}});
 const db=new DatabaseSync(file);
 try{
   const insert=db.prepare("INSERT INTO equipped_items(player_id,slot,stack_id,item_type_id,locked,created_at,equipped_at,quality_json) VALUES(?,?,?,?,1,1,2,?)");
   const bag=db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,1,1)");
   const bows=Object.values(EQUIPMENT).filter(i=>i.hand==="bow");
   assert.ok(bows.length>=10);
   for(const conflict of ["free","blocked","blocked-full"]){
    for(const {itemTypeId:id,slot} of bows){
     assert.equal(slot,"right-hand");
     const key=randomUUID(), sid=randomUUID(), quality=rollMeadowQuality(ITEM.acornBow,randomUUID(),()=>.99)!;
     const login=()=>s.save.loadOrCreatePlayer(key,"Archer");
     const {playerId}=await login();
     insert.run(playerId,"left-hand",sid,id,JSON.stringify(quality));
     if(conflict!=="free")insert.run(playerId,"right-hand",randomUUID(),ITEM.trackerSword,null);
     if(conflict==="blocked-full")for(let n=0;n<BAG_MAX_STACKS;n++)bag.run(randomUUID(),playerId,ITEM.travelerShield);
     await login();await login();
     const row=db.prepare("SELECT slot,locked,quality_json FROM equipped_items WHERE stack_id=? UNION ALL SELECT 'bag',locked,quality_json FROM item_stacks WHERE stack_id=?").all(sid,sid);
     assert.equal(row.length,1);
     assert.equal(row[0]!.slot,conflict==="free"?"right-hand":conflict==="blocked"?"bag":"left-hand");
     assert.equal(row[0]!.locked,1);
     assert.deepEqual(JSON.parse(String(row[0]!.quality_json)),quality);
     if(conflict!=="free")assert.equal((await s.equipment.getEquipped(playerId)).find(e=>e.slot==="right-hand")?.itemTypeId,ITEM.trackerSword);
    }
   }
 }finally{db.close();await s.save.close();rmSync(dir,{recursive:true,force:true})}
});
