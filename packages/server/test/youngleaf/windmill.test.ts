import { PACK_RETURN } from "../../src/rooms/pack-return.ts";
import { RouteGrid,findRoute } from "../../../client/src/logic/route.ts";
import { setGearEffects,setClassTrial } from "../../src/growth/combat-stats.ts";
import {rollForestQuality,meadowLevel} from "@upclass/shared/data/meadow-quality.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import {ROOM_MILL} from "@upclass/shared/data/world.ts";
import { C2S } from "@upclass/shared";
import { AMBER_OPEN,MILL_OPEN } from "@upclass/shared/data/west-access.ts";
import { WINDMILL_BLUFF } from "@upclass/shared/data/maps.ts";
import { farmCrowdPlans } from "@upclass/shared/data/farm-crowd.ts";
import { MILL_GEAR, MILL_ITEMS } from "@upclass/shared/data/windmill.generated.ts";

import { MILL_SITES, MILL_TYPES } from "@upclass/shared/data/forest-monsters.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { SELL_PRICES, lootPrice } from "@upclass/shared/data/shop.ts";
import { capBelow,expectLevelAfterGain,expectOldMapCap,expectStopsAtCap,levelAfterKill } from "./level-cap.ts"; // G18.71 เช็กเลเวลตามเพดาน MAX_LEVEL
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
test("G6.68 sites, drops, prices and level cap",()=>{
 const plans=planYoungleaf(compileCollision(WINDMILL_BLUFF),WINDMILL_BLUFF.spawn,MILL_SITES);
 assert.equal(new Set(plans.map(p=>p.id)).size,38);
 assert.equal(new Set(plans.map(p=>[p.home.x,p.home.y].join())).size,38);
 const world=compileCollision(WINDMILL_BLUFF);

 const grid=new RouteGrid(world,{radius:16});
 for(const p of plans){
   assert.ok(!isBlocked(world,p.home.x,p.home.y,p.def.bodyRadius));
   for(const g of WINDMILL_BLUFF.links!){
     assert.ok(Math.hypot(p.home.x-g.arrive.x,p.home.y-g.arrive.y)>=400,p.id);
     const dest=findRoute(grid,g.arrive,p.home)?.at(-1);
     assert.ok(dest && Math.hypot(dest.x-p.home.x,dest.y-p.home.y)<=32,p.id);
   }
 }
 assert.equal(MILL_TYPES.length,19);
 assert.equal(MILL_GEAR.length,9);
 const found=new Set<string>();
 for(const def of MILL_TYPES){
   const table=def.drops;
   assert.equal(pickDrop(table,()=>0)?.itemTypeId,"wb-mill");
   assert.equal(pickDrop(table,()=>.00055)?.itemTypeId,"wb-diadem");
   let cursor=0;
   for(const d of table){
     assert.ok(ITEM_TYPES[d.itemTypeId]);found.add(d.itemTypeId);
     assert.equal(pickDrop(table,()=>cursor+d.chance/2)?.itemTypeId,d.itemTypeId);
     cursor+=d.chance;
   }
   assert.ok(cursor<1);assert.equal(pickDrop(table,()=>.99999),undefined);
 }
 assert.equal(found.size,36);
 // (G6.109) ตารางของ Codex ตรวจด้วย pickDrop (ก่อนลดอัตรา) · ราคาของทั่วไป = ราคา Codex × COMMON_PRICE_RATE
 for(const i of MILL_ITEMS)assert.equal(SELL_PRICES[i.id],lootPrice(i.id,i.pool,i.sell));
 if(MILL_OPEN){
   expectLevelAfterGain(32,125299,36); // G18.71 G4.33 ตามตาราง Lv 20–49 ใช้เมื่อเพดานถึง · ต่ำกว่าต้องหยุดที่เพดาน
   expectLevelAfterGain(32,125300,37);
   if(!AMBER_OPEN)expectOldMapCap(32,200000,37); // เพดานเดิมตอนรากอำพันปิด
 }
});
test("real room: kill, break, collect, equip and respawn at windmill",{skip:!MILL_OPEN},async()=>{
 const dir=mkdtempSync(path(tmpdir(),"forest-room-"));
 const services=createDurableServices(path(dir,"room.sqlite"),{sqlite:{checkpointWorker:false}});
 const key="forest-trial-warrior";
 const {playerId}=await services.save.loadOrCreatePlayer(key,"Hunter");
 await services.save.applyKillReward({playerId,rewardId:"mill-level-seed",expGained:28199,newLevel:36,newExp:28199});
 await services.world.setLastMap(playerId,WINDMILL_BLUFF.id);
 const server=await bootFreePort(createServer(services));
 const prior=setGearEffects(true);setClassTrial(true);
 try{
   configureFieldRoom({manualClock:{t:1_000_000},random:()=>.00045,monsterBreak:true});
   const room=await server.createRoom(ROOM_MILL,{}) as unknown as FieldRoom;
   const a=await join(server,room,key,"Hunter");
   const p=room.state.players.get(a.sessionId)!;
   assert.equal(p.level,36);
   assert.equal(room.state.monsters.size,38+farmCrowdPlans(WINDMILL_BLUFF.id).length); // G6.78 จุดเดิมของ Codex + จุดเพิ่มแมพฟาร์ม
   const m=room.monster("hollow.mill-flour-mimic.31-1")!;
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
   const hat=bag.find(i=>i.itemTypeId==="wb-diadem")!;
   assert.ok(hat.quality);
   assert.equal(p.level,levelAfterKill(36,37)); // G18.71 เพดานต่ำกว่า 37 = คงเลเวลเดิม EXP 0
   if(capBelow(37))expectStopsAtCap(p,36);
   assert.equal((await services.save.loadOrCreatePlayer(key,"Hunter")).level,levelAfterKill(36,37));
   await sendAndWait(room,a,C2S.equip,{requestId:newRequestId(),stackId:hat.stackId});
   assert.ok((await services.equipment.getEquipped(playerId)).some(w=>w.itemTypeId===hat.itemTypeId));
   p.x=60;p.y=60; // (G6.156) ยังมีคนสู้กับฝูงนี้ ตัวที่ตายไม่กลับมา: เดินออกก่อน
   for(let n=0;n<PACK_RETURN.capMs/25+20;n++)room.advance(25); // (G6.156) เพื่อนในฝูงยังอยู่ ตัวที่ตายรอไม่เกินนี้
   assert.ok(m.alive && m.state.shield===m.def.shield?.max);
 }finally{setGearEffects(prior);setClassTrial(false);resetFieldRoomConfig();await server.cleanup();await server.shutdown();await services.save.close();rmSync(dir,{recursive:true,force:true});}
});

test("Windmill combined hand group, alternative helm and threshold bonuses",()=>{
 const worn=(slot:string,id:string)=>({slot,itemTypeId:"wb-"+id});
 const hands=[worn("right-hand","saber"),worn("left-hand","wall")];
 assert.equal(gearSets(hands).active,null);
 for(const head of ["crest","diadem"]){
   const three=[...hands,worn("head",head),worn("legs","legs")];
   assert.equal(gearSets(three.slice(0,3)).active,null); // (G7.193) เริ่มที่ 3 ส่วน มือนับครั้งเดียว
   assert.equal(activeGearTotals(three,"warrior").mp,(head==="diadem"?18:0));
   assert.deepEqual(activeGearTotals(three,"warrior").bonus,{hp:20,break:200});
   assert.equal(activeGearTotals(three,"mage").bonus,undefined);
   assert.deepEqual(activeGearTotals([...three,worn("body","coat")],"warrior").bonus,{hp:20,break:200,damage:175,guard:75});
 }
});

test("G6.68 all nine equipment types use 60/25/15 grades, distinct affixes and level 35",()=>{
 for(const item of MILL_GEAR){
   assert.equal(meadowLevel(item.id),35);
   for(const [index,grade] of ["common","uncommon","rare"].entries()){
     const q=rollForestQuality(item.id,"test",()=>[.59,.84,.85][index]!)!;
     assert.equal(q.grade,grade);
     assert.equal(q.options.length,index);
     assert.equal(new Set(q.options.map(o=>o.id)).size,index);
   }
 }
 const piece=(slot:string,itemTypeId:string)=>({slot,itemTypeId,quality:rollForestQuality(itemTypeId,itemTypeId,()=>0)!});
 const mage=activeGearTotals([piece("right-hand","wb-staff"),piece("left-hand","wb-book")],"mage");
 assert.equal(mage.matk,50);assert.equal(mage.mp,42);assert.equal(mage.stats.int,11);
 assert.equal(activeGearTotals([{slot:"right-hand",itemTypeId:"wb-bow"}],"archer").atk,29);
});

test("Windmill set pays HP, guard, damage and gauge bonus exactly once with either head",()=>{
 for(const role of ["warrior","mage","archer"] as const){
   for(const head of ["crest","diadem"]){
     const gear=MILL_GEAR.filter(i=>i.id!=="wb-"+(head==="crest"?"diadem":"crest")&&
      (!i.kind||(role==="mage"?["staff","spellbook"]:role==="archer"?["bow"]:["sword","shield"]).includes(i.kind)))
      .map(i=>({slot:i.slot,itemTypeId:i.id}));
     const worn=activeGearTotals(gear,role);
     assert.deepEqual(worn.bonus,{hp:20,break:200,damage:175,guard:75});
     assert.equal(worn.hp,head==="diadem"?44:20);
     assert.equal(worn.mp,(role==="mage"?42:0)+(head==="diadem"?18:0));
     assert.equal(gearSets(gear).counts.windmill,4);
     const clothing=gear.filter(g=>!g.slot.endsWith("-hand"));
     assert.equal(activeGearTotals(clothing.slice(0,2),role).bonus,undefined);
     assert.equal(clothing.length,3);
     assert.deepEqual(activeGearTotals(clothing,role).bonus,{hp:20,break:200});
   }
 }
});
