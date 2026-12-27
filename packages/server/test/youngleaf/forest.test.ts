import { gearSets } from "@upclass/shared/rules/gear-sets.ts";
import { SET_BY_ID } from "@upclass/shared/data/field-catalog.ts";
import { activeEquipment } from "@upclass/shared/data/equipment.ts";
import {classHatRole} from "@upclass/shared/data/equipment.ts";
import {CAMP_GEAR} from "@upclass/shared/data/camp.generated.ts";
import {TOWER_GEAR} from "@upclass/shared/data/tower.generated.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import {ROOM_HOLLOWWOOD} from "@upclass/shared/data/world.ts";
import { C2S } from "@upclass/shared";
import { HOLLOWWOOD_OPEN } from "@upclass/shared/data/west-access.ts";
import { HOLLOWWOOD_01 } from "@upclass/shared/data/maps.ts";
import { farmCrowdPlans } from "@upclass/shared/data/farm-crowd.ts";
import { STAIRS_GEAR } from "@upclass/shared/data/stairs.generated.ts";
import { FOREST_ITEMS, FOREST_GEAR } from "@upclass/shared/data/forest-loot.generated.ts";
import { FOREST_SITES, FOREST_TYPES } from "@upclass/shared/data/forest-monsters.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { SELL_PRICES, lootPrice } from "@upclass/shared/data/shop.ts";
import { applyExpGain } from "@upclass/shared/rules/progression.ts";
import { PACK_RETURN } from "../../src/rooms/pack-return.ts";
import { activeGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { rollForestQuality } from "@upclass/shared/data/meadow-quality.ts";
import { pickDrop } from "@upclass/shared/rules/combat.ts";
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { planYoungleaf } from "../../src/rooms/spawns.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { createServer } from "../../src/app.ts";

import { configureFieldRoom,resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { join, newRequestId, sendAndWait } from "../rooms/helpers.ts";

test("Hollowwood 36 homes, 18 profiles, approved one-winner probabilities and 58 items",()=>{
 const world=compileCollision(HOLLOWWOOD_01);
 const plans=planYoungleaf(world,HOLLOWWOOD_01.spawn,FOREST_SITES);
 assert.equal(new Set(plans.map(p=>p.id)).size,36);
 assert.equal(FOREST_TYPES.length,18);
 for(const p of plans)assert.ok(!isBlocked(world,p.home.x,p.home.y,p.def.bodyRadius));
 for(const def of FOREST_TYPES){
   const table=def.drops;
   assert.equal(pickDrop(table,()=>0)?.itemTypeId,"hw-moss-crown");
   assert.equal(pickDrop(table,()=>.00055)?.itemTypeId,"hw-gate-lantern");
   assert.equal(pickDrop(table,()=>.999),undefined);
   let free=1-.0006;
   for(const d of table.filter(r=>r.pool!=="mapRare").sort((a,b)=>a.chance-b.chance)){
     assert.ok(Math.abs(d.winnerChance!-d.chance*free)<1e-10);
     free*=1-d.chance;
   }
 }
 assert.equal(new Set(FOREST_TYPES.flatMap(i=>i.drops.map(d=>d.itemTypeId))).size,58);
 for(const i of FOREST_ITEMS){
    assert.equal(ITEM_TYPES[i.id]?.name,i.name);
    assert.equal(SELL_PRICES[i.id],lootPrice(i.id,i.pool,i.sell)); // (G6.109) ของทั่วไปรับซื้อแพงขึ้น
 }
 // (G4.27) Lv 10 → 15 = 2,800 + 3,600 + 4,400 + 5,200 + 6,200 (เดิม 4,750)
 if(HOLLOWWOOD_OPEN){assert.equal(applyExpGain(10,0,15399).level,14);assert.equal(applyExpGain(10,0,15400).level,15);}
});

test("all equipment: grant, pick up once, restrictions, swaps, rolled stats and SQLite reopen", async()=>{
 const dir=mkdtempSync(path(tmpdir(),"forest-qa-"));
 const open=()=>createDurableServices(path(dir,"test.sqlite"),{sqlite:{checkpointWorker:false}});
 let s=open();
 try{
   // (G18.54) One player per gear group: all 80 pieces × 3 rolls = 240 pickups would overflow one
   // 200-stack bag (BAG_MAX_STACKS), and pickup then rightly answers bag-full.
   const players:string[]=[];
   for(const [g,group] of [FOREST_GEAR,STAIRS_GEAR,TOWER_GEAR,CAMP_GEAR].entries()){
   const {playerId}=await s.save.loadOrCreatePlayer("test-hollow-gear-"+g,"Forest");
   players.push(playerId);
   for(const i of group){
     const role=classHatRole(i.id) ?? (i.kind==="bow"||i.kind==="quiver"?"archer":i.kind==="staff"||i.kind==="spellbook"?"mage":"warrior");
     for(const [n,x] of [.01,.6,.85].entries()){
       const quality=rollForestQuality(i.id,randomUUID(),()=>x)!;
       assert.equal(quality.options.length,n);
       assert.equal(new Set(quality.options.map(o=>o.id)).size,n);
       const [d]=s.loot.spawnDrops({monsterId:randomUUID(),x:1,y:1,topDamagePlayerId:playerId,now:0,
         drops:[{itemTypeId:i.id,qty:1,x:1,y:1,quality}]});
       const request={requestId:randomUUID(),playerId,playerX:1,playerY:1,dropId:d!.dropId,now:1};
       const result=await s.loot.pickup(request);
       assert.ok(result.ok&&result.stack,JSON.stringify(result));
       assert.deepEqual(result,await s.loot.pickup(request));
       const stackId=result.stack.stackId;
       const equip=(level:number,r:"warrior"|"archer"|"mage")=>s.equipment.answer({requestId:randomUUID(),playerId,kind:"equip",level,role:r,stackId,dead:false});
       assert.equal((await equip(i.level-1,role)).ok,false);
       if(i.kind||classHatRole(i.id))assert.equal((await equip(i.level,role==="mage"?"warrior":"mage")).ok,false);
       assert.ok((await equip(i.level,role)).ok);
       const worn=(await s.equipment.getEquipped(playerId)).find(w=>w.slot===i.slot)!;
       assert.deepEqual(worn.quality,quality);
       const totals=activeGearTotals([worn],role);
       assert.deepEqual(totals.stats,i.stats);
       for(const [k,val] of Object.entries(i.bonus))assert.equal(totals[k as "atk"],val+(totals.bonus?.[k as "mp"]??0));
       for(const opt of quality.options)assert.equal(totals.bonus?.[opt.id],opt.value);
     }
   }
   }
   const worn=await Promise.all(players.map(id=>s.equipment.getEquipped(id)));
   await s.save.close();s=open();
   assert.deepEqual(await Promise.all(players.map(id=>s.equipment.getEquipped(id))),worn);
 }finally{await s.save.close();rmSync(dir,{recursive:true,force:true});}
});

test("real room: kill, break, collect, equip and respawn in forest",{skip:!HOLLOWWOOD_OPEN},async()=>{
 const dir=mkdtempSync(path(tmpdir(),"forest-room-"));
 const services=createDurableServices(path(dir,"room.sqlite"),{sqlite:{checkpointWorker:false}});
 const key="forest-trial-warrior";
 const {playerId}=await services.save.loadOrCreatePlayer(key,"Hunter");
 await services.world.setLastMap(playerId,HOLLOWWOOD_01.id);
 const server=await bootFreePort(createServer(services));
 try{
   // (G6.93) monsterPack ปิด: ตัวละครนี้มีเลือด Lv 1 เทสต์นี้ดูฆ่า เก็บ สวม เกิดใหม่ของมอนตัวเดียว · ฝูงรุม: rooms/monster-pack.test.ts
   configureFieldRoom({manualClock:{t:1_000_000},random:()=>.00045,monsterBreak:true,monsterPack:null});
   const room=await server.createRoom(ROOM_HOLLOWWOOD,{}) as unknown as FieldRoom;
   const a=await join(server,room,key,"Hunter");
   const p=room.state.players.get(a.sessionId)!;
   p.level=15;
   assert.equal(room.state.monsters.size,36+farmCrowdPlans(HOLLOWWOOD_01.id).length); // G6.78 จุดเดิมของ Codex + จุดเพิ่มแมพฟาร์ม
   const m=room.monster("hollow.thorn-chestnut.10-1")!;
   // (G3.10) โล่ฟื้นหลังสตันได้ ตัวละครนี้มีพลังตี Lv 1 จึงให้ตีได้นานพอ · (G6.93) ปิดฝูงรุม เทสต์นี้ดูมอนตัวเดียว
   let broke=false;
   for(let attack=0;attack<120&&m.alive;attack++){
     p.hp=p.maxHp; // (G3.10) เลือด Lv 1 ต้องอยู่ได้ตลอดการสู้ที่นานขึ้น
     p.x=m.state.x+48;p.y=m.state.y;
     await sendAndWait(room,a,C2S.attack,{requestId:newRequestId(),kind:"basic",targetId:m.id,aimX:m.state.x,aimY:m.state.y});
     for(let n=0;n<36;n++){room.advance(25);if(m.state.stunUntil>room.now)broke=true;}
   }
   assert.ok(broke);
   assert.equal(m.alive,false);
   assert.equal(room.state.drops.size,1);
   const drop=[...room.state.drops.values()][0]!;
   p.x=drop.x;p.y=drop.y;
   await sendAndWait(room,a,C2S.pickup,{requestId:newRequestId(),dropId:drop.id});
   const bag=await services.save.getInventory(playerId);
   const hat=bag.find(i=>i.itemTypeId==="hw-moss-crown")!;
   assert.ok(hat.quality);
   await sendAndWait(room,a,C2S.equip,{requestId:newRequestId(),stackId:hat.stackId});
   assert.ok((await services.equipment.getEquipped(playerId)).some(w=>w.itemTypeId===hat.itemTypeId));
   for(let n=0;n<PACK_RETURN.capMs/25+20;n++)room.advance(25); // (G6.106) เพื่อนในฝูงยังอยู่ ตัวที่ตายรอไม่เกิน 20 วินาที
   assert.ok(m.alive && m.state.shield===m.def.shield?.max);
 }finally{resetFieldRoomConfig();await server.cleanup();await server.shutdown();await services.save.close();rmSync(dir,{recursive:true,force:true});}
});

test("G7.92 every Lv15 set, role, slot, and independent drop maps to real combat",()=>{
  const seen=new Set<string>();
  for(const family of ["maple","slate"] as const){
    const pieces=FOREST_GEAR.filter(i=>SET_BY_ID[i.id]===family);
    assert.equal(pieces.length,11);
    for(const role of ["warrior","mage","archer"] as const){
      const worn=pieces.filter(i=>activeEquipment(i.slot,i.id,role)).map(i=>({slot:i.slot,itemTypeId:i.id}));
      assert.equal(worn.length,5);assert.equal(new Set(worn.map(i=>i.slot)).size,5);
      assert.equal(gearSets(worn).counts[family],4);
      assert.equal(gearSets(worn.filter(i=>i.slot.endsWith("hand"))).active,null);
      const total=activeGearTotals(worn,role);
      assert.deepEqual(total.bonus,family==="maple"?{damage:100,crit:75,break:150}:{hp:18,guard:125,break:150});
      assert.equal(total[role==="mage"?"matk":"atk"],role==="mage"?11:12);
      for(const item of worn){
        assert.equal(activeGearTotals([item],role).bonus,undefined);
        const table=FOREST_TYPES.find(m=>m.drops.some(x=>x.itemTypeId===item.itemTypeId))!.drops;
        const rolls=[.9,...table.filter(i=>i.pool!=="mapRare").map(i=>i.itemTypeId===item.itemTypeId?0:.9999)];
        assert.equal(pickDrop(table,()=>rolls.shift()!)?.itemTypeId,item.itemTypeId);
        seen.add(item.itemTypeId);
      }
    }
  }
  assert.equal(seen.size,22);
});
