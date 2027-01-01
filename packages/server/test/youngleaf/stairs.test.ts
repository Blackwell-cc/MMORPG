import { PACK_RETURN } from "../../src/rooms/pack-return.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import {ROOM_STAIRS} from "@upclass/shared/data/world.ts";
import { C2S } from "@upclass/shared";
import { WEST_OPEN } from "@upclass/shared/data/west-access.ts";
import { FOREST_STAIRS } from "@upclass/shared/data/maps.ts";
import { farmCrowdPlans } from "@upclass/shared/data/farm-crowd.ts";
import { STAIRS_GEAR, STAIRS_ITEMS } from "@upclass/shared/data/stairs.generated.ts";

import { STAIRS_SITES, STAIRS_TYPES } from "@upclass/shared/data/forest-monsters.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { SELL_PRICES, lootPrice } from "@upclass/shared/data/shop.ts";
import { expectLevelAfterGain } from "./level-cap.ts"; // G18.71 เช็กเลเวลตามเพดาน MAX_LEVEL
import { activeGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { pickDrop } from "@upclass/shared/rules/combat.ts";
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { planYoungleaf } from "../../src/rooms/spawns.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { createServer } from "../../src/app.ts";

import { configureFieldRoom,resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { join, newRequestId, sendAndWait } from "../rooms/helpers.ts";

import { gearSets } from "@upclass/shared/rules/gear-sets.ts";
test("G6.53 sites, drops, prices and level cap",()=>{
 const plans=planYoungleaf(compileCollision(FOREST_STAIRS),FOREST_STAIRS.spawn,STAIRS_SITES);
 assert.equal(new Set(plans.map(p=>p.id)).size,36);
 assert.equal(new Set(plans.map(p=>[p.home.x,p.home.y].join())).size,36);
 const world=compileCollision(FOREST_STAIRS);
 for(const p of plans)assert.ok(!isBlocked(world,p.home.x,p.home.y,p.def.bodyRadius));
 assert.equal(STAIRS_TYPES.length,18);
 assert.equal(STAIRS_GEAR.length,22);
 const found=new Set<string>();
 for(const def of STAIRS_TYPES){
   const table=def.drops;
   assert.equal(pickDrop(table,()=>0)?.itemTypeId,"fs-noon-core");
   assert.equal(pickDrop(table,()=>.00055)?.itemTypeId,"fs-sun-band");
   let cursor=0;
   for(const d of table){
     assert.ok(ITEM_TYPES[d.itemTypeId]);found.add(d.itemTypeId);
     assert.equal(pickDrop(table,()=>cursor+d.chance/2)?.itemTypeId,d.itemTypeId);
     cursor+=d.chance;
   }
   assert.ok(cursor<1);assert.equal(pickDrop(table,()=>.99999),undefined);
 }
 assert.equal(found.size,49);
 // (G6.109) ตารางของ Codex ตรวจด้วย pickDrop (ก่อนลดอัตรา) · ราคาของทั่วไป = ราคา Codex × COMMON_PRICE_RATE
 for(const i of STAIRS_ITEMS)assert.equal(SELL_PRICES[i.id],lootPrice(i.id,i.pool,i.sell));
 // (G4.27) 17 → 20 = 45,500 (เดิม 5,800) + 20 → 22 ยังเป็นเลขเดิม 4,900 รอตารางเกิน Lv 20
 if(WEST_OPEN)expectLevelAfterGain(17,35900,22); // G18.71 G4.33 ตามตาราง Lv 20–49 ใช้เมื่อเพดานถึง · ต่ำกว่าต้องหยุดที่เพดาน
});
test("G6.53 legacy items combine, two hands count once, no stacking or off-class bonuses",()=>{
 const worn=(slot:string,itemTypeId:string)=>({slot,itemTypeId});
 const maple=[worn("head","fs-maple-band"),worn("body","hw-scarlet-mantle"),worn("right-hand","hw-maple-bow")];
 // (G7.193) เมเปิลเริ่มที่ 3 ส่วน ครบ 4 ส่วนได้สองขั้น · Mage ไม่นับธนูจึงเหลือ 2
 const legs=worn("legs","fs-maple-legs");
 assert.deepEqual(activeGearTotals(maple,"archer").bonus,{damage:100});
 assert.deepEqual(activeGearTotals([...maple,legs],"archer").bonus,{damage:100,crit:75,break:150});
 assert.equal(activeGearTotals(maple,"mage").bonus,undefined);
 assert.deepEqual(activeGearTotals([...maple,legs],"mage").bonus,{damage:100});
 const slate=[worn("right-hand","fs-solar-blade"),worn("left-hand","hw-shale-wall"),worn("legs","fs-slate-legs"),worn("body","fs-slate-vest")];
 assert.equal(activeGearTotals([maple[0]!,worn("legs","fs-maple-band")],"warrior").bonus,undefined);
 assert.equal(gearSets(slate.slice(0,2)).active,null);
 assert.equal(activeGearTotals(slate,"warrior").hp,18);
 assert.deepEqual(activeGearTotals(slate,"warrior").bonus,{hp:18});
 assert.deepEqual(activeGearTotals([...slate,worn("head","fs-slate-helm")],"warrior").bonus,{hp:18,guard:125,break:150});
 assert.equal(gearSets([...maple.slice(0,2),...slate.slice(0,3)]).active,null);
 assert.equal(gearSets([...maple.slice(0,2),legs,...slate.slice(0,2)]).active,"maple");
});
test("real room: kill, break, collect, equip and respawn in stairs",{skip:!WEST_OPEN},async()=>{
 const dir=mkdtempSync(path(tmpdir(),"forest-room-"));
 const services=createDurableServices(path(dir,"room.sqlite"),{sqlite:{checkpointWorker:false}});
 const key="forest-trial-warrior";
 const {playerId}=await services.save.loadOrCreatePlayer(key,"Hunter");
 await services.world.setLastMap(playerId,FOREST_STAIRS.id);
 const server=await bootFreePort(createServer(services));
 try{
   // (G6.95) ลูกแพร์ 16-1 อยู่ในฝูง 5 ตัว: ปิดการช่วยกันสู้ (G6.93) เทสต์นี้ดูฆ่า เก็บ สวม เกิดใหม่ของมอนตัวเดียว · ฝูงรุม: rooms/monster-pack.test.ts
   configureFieldRoom({manualClock:{t:1_000_000},random:()=>.00045,monsterBreak:true,monsterPack:null});
   const room=await server.createRoom(ROOM_STAIRS,{}) as unknown as FieldRoom;
   const a=await join(server,room,key,"Hunter");
   const p=room.state.players.get(a.sessionId)!;
   p.level=20;
   // (G6.95) ตีปกติโดนลูกแพร์ข้างๆ ในฝูงด้วย (G3.9 กวาดเป็นกรวย) ตัวที่โดนตีสู้กลับ: เลือดผู้ทดสอบสูงพอให้อยู่ถึงตอนเก็บของและสวม
   p.maxHp=100_000;
   assert.equal(room.state.monsters.size,36+farmCrowdPlans(FOREST_STAIRS.id).length); // G6.78 จุดเดิมของ Codex + จุดเพิ่มแมพฟาร์ม
   const m=room.monster("hollow.stairs-hidden-pear.16-1")!;
   let broke=false;
   for(let attack=0;attack<40&&m.alive;attack++){
     p.hp=p.maxHp; // (G3.7) no automatic revive any more: the level 1 health of this player must last the whole fight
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
   const hat=bag.find(i=>i.itemTypeId==="fs-sun-band")!;
   assert.ok(hat.quality);
   await sendAndWait(room,a,C2S.equip,{requestId:newRequestId(),stackId:hat.stackId});
   assert.ok((await services.equipment.getEquipped(playerId)).some(w=>w.itemTypeId===hat.itemTypeId));
   for(let n=0;n<PACK_RETURN.capMs/25+20;n++)room.advance(25); // (G6.156) เพื่อนในฝูงยังอยู่ ตัวที่ตายรอไม่เกินนี้
   assert.ok(m.alive && m.state.shield===m.def.shield?.max);
 }finally{resetFieldRoomConfig();await server.cleanup();await server.shutdown();await services.save.close();rmSync(dir,{recursive:true,force:true});}
});
