import { PACK_RETURN } from "../../src/rooms/pack-return.ts";
import {rollForestQuality,meadowLevel} from "@upclass/shared/data/meadow-quality.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import {ROOM_CAMP} from "@upclass/shared/data/world.ts";
import {fieldDrops} from "@upclass/shared/rules/assassin-drops.ts"; // (G6.116) the room rolls this table since G7.138
import { C2S } from "@upclass/shared";
import { CAMP_OPEN,MILL_OPEN } from "@upclass/shared/data/west-access.ts";
import { CARAVAN_CAMP } from "@upclass/shared/data/maps.ts";
import { farmCrowdPlans } from "@upclass/shared/data/farm-crowd.ts";
import { CAMP_GEAR, CAMP_ITEMS } from "@upclass/shared/data/camp.generated.ts";

import { CAMP_SITES, CAMP_TYPES } from "@upclass/shared/data/forest-monsters.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { SELL_PRICES, lootPrice } from "@upclass/shared/data/shop.ts";
import { expectLevelAfterGain,expectOldMapCap } from "./level-cap.ts"; // G18.71 เช็กเลเวลตามเพดาน MAX_LEVEL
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
test("G6.59 sites, drops, prices and level cap",()=>{
 const plans=planYoungleaf(compileCollision(CARAVAN_CAMP),CARAVAN_CAMP.spawn,CAMP_SITES);
 assert.equal(new Set(plans.map(p=>p.id)).size,38);
 assert.equal(new Set(plans.map(p=>[p.home.x,p.home.y].join())).size,38);
 const world=compileCollision(CARAVAN_CAMP);
 for(const p of plans)assert.ok(!isBlocked(world,p.home.x,p.home.y,p.def.bodyRadius));
 assert.equal(CAMP_TYPES.length,19);
 assert.equal(CAMP_GEAR.length,13);
 const found=new Set<string>();
 for(const def of CAMP_TYPES){
   const table=def.drops;
   assert.equal(pickDrop(table,()=>0)?.itemTypeId,"cc-wagon");
   assert.equal(pickDrop(table,()=>.00055)?.itemTypeId,"cc-diadem");
   let cursor=0;
   for(const d of table){
     assert.ok(ITEM_TYPES[d.itemTypeId]);found.add(d.itemTypeId);
     assert.equal(pickDrop(table,()=>cursor+d.chance/2)?.itemTypeId,d.itemTypeId);
     cursor+=d.chance;
   }
   assert.ok(cursor<1);assert.equal(pickDrop(table,()=>.99999),undefined);
 }
 assert.equal(found.size,40);
 // (G6.109) ตารางของ Codex ตรวจด้วย pickDrop (ก่อนลดอัตรา) · ราคาของทั่วไป = ราคา Codex × COMMON_PRICE_RATE
 for(const i of CAMP_ITEMS)assert.equal(SELL_PRICES[i.id],lootPrice(i.id,i.pool,i.sell));
 if(CAMP_OPEN){
   expectLevelAfterGain(27,92099,31); // G18.71 G4.33 ตามตาราง Lv 20–49 ใช้เมื่อเพดานถึง · ต่ำกว่าต้องหยุดที่เพดาน
   expectLevelAfterGain(27,92100,32);
   if(!MILL_OPEN)expectOldMapCap(32,50000,32); // เพดานเดิมตอนกังหันปิด
 }
});
test("real room: kill, break, collect, equip and respawn in camp",{skip:!CAMP_OPEN},async()=>{
 const dir=mkdtempSync(path(tmpdir(),"forest-room-"));
 const services=createDurableServices(path(dir,"room.sqlite"),{sqlite:{checkpointWorker:false}});
 const key="forest-trial-warrior";
 const {playerId}=await services.save.loadOrCreatePlayer(key,"Hunter");
 await services.world.setLastMap(playerId,CARAVAN_CAMP.id);
 const server=await bootFreePort(createServer(services));
 try{
   configureFieldRoom({manualClock:{t:1_000_000},random:()=>.00045,monsterBreak:true,monsterPack:null});
   const room=await server.createRoom(ROOM_CAMP,{}) as unknown as FieldRoom;
   const a=await join(server,room,key,"Hunter");
   const p=room.state.players.get(a.sessionId)!;
   p.level=30;
   assert.equal(room.state.monsters.size,38+farmCrowdPlans(CARAVAN_CAMP.id).length); // G6.78 จุดเดิมของ Codex + จุดเพิ่มแมพฟาร์ม
   const m=room.monster("hollow.camp-provision-rat.26-1")!;
   // (G3.10) โล่ฟื้นหลังสตันได้ ตัวละครนี้มีพลังตี Lv 1 จึงให้ตีได้นานพอ · (G6.93) ปิดฝูงรุม เทสต์นี้ดูมอนตัวเดียว
   let broke=false;
   for(let attack=0;attack<120&&m.alive;attack++){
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
   const hat=bag.find(i=>i.itemTypeId==="cc-diadem")!;
   assert.ok(hat.quality);
   await sendAndWait(room,a,C2S.equip,{requestId:newRequestId(),stackId:hat.stackId});
   assert.ok((await services.equipment.getEquipped(playerId)).some(w=>w.itemTypeId===hat.itemTypeId));
   for(let n=0;n<PACK_RETURN.capMs/25+20;n++)room.advance(25); // (G6.156) เพื่อนในฝูงยังอยู่ ตัวที่ตายรอไม่เกินนี้
   assert.ok(m.alive && m.state.shield===m.def.shield?.max);
 }finally{resetFieldRoomConfig();await server.cleanup();await server.shutdown();await services.save.close();rmSync(dir,{recursive:true,force:true});}
});

test("Camp combined hand group, alternative helm and threshold bonuses",()=>{
 const worn=(slot:string,id:string)=>({slot,itemTypeId:"cc-"+id});
 const hands=[worn("right-hand","saber"),worn("left-hand","wall")];
 assert.equal(gearSets(hands).active,null);
 for(const head of ["crest","diadem"]){
   const three=[...hands,worn("head",head),worn("legs","legs")];
   assert.equal(gearSets(three.slice(0,3)).active,null); // (G7.193) เริ่มที่ 3 ส่วน มือนับครั้งเดียว
   assert.equal(activeGearTotals(three,"warrior").mp,(head==="diadem"?15:0)+10);
   assert.deepEqual(activeGearTotals(three,"warrior").bonus,{hp:15,mp:10});
   assert.equal(activeGearTotals(three,"mage").bonus,undefined);
   assert.deepEqual(activeGearTotals([...three,worn("body","coat")],"warrior").bonus,{hp:15,mp:10,damage:150,break:150});
 }
});

test("G6.59 all thirteen equipment types use 60/25/15 grades, distinct affixes and level 30",()=>{
 for(const item of CAMP_GEAR){
   assert.equal(meadowLevel(item.id),30);
   for(const [index,grade] of ["common","uncommon","rare"].entries()){
     const q=rollForestQuality(item.id,"test",()=>[.59,.84,.85][index]!)!;
     assert.equal(q.grade,grade);
     assert.equal(q.options.length,index);
     assert.equal(new Set(q.options.map(o=>o.id)).size,index);
   }
 }
 const piece=(slot:string,itemTypeId:string)=>({slot,itemTypeId,quality:rollForestQuality(itemTypeId,itemTypeId,()=>0)!});
 const mage=activeGearTotals([piece("right-hand","cc-staff"),piece("left-hand","cc-book")],"mage");
 assert.equal(mage.matk,30);assert.equal(mage.mp,36);assert.equal(mage.stats.int,9);
 assert.equal(activeGearTotals([{slot:"right-hand",itemTypeId:"cc-bow"}],"archer").atk,24);
});

test("Caravan set pays HP, MP, damage and gauge bonus exactly once with either head",()=>{
 for(const role of ["warrior","mage","archer"] as const){
   for(const head of ["crest","diadem"]){
     const gear=CAMP_GEAR.filter(i=>!i.id.startsWith("cc-guard-")&&i.id!=="cc-"+(head==="crest"?"diadem":"crest")&&
      (!i.kind||(role==="mage"?["staff","spellbook"]:role==="archer"?["bow"]:["sword","shield"]).includes(i.kind)))
      .map(i=>({slot:i.slot,itemTypeId:i.id}));
     const worn=activeGearTotals(gear,role);
     assert.deepEqual(worn.bonus,{hp:15,mp:10,damage:150,break:150});
     assert.equal(worn.hp,head==="diadem"?35:15);
     assert.equal(worn.mp,(role==="mage"?36:0)+(head==="diadem"?15:0)+10);
     assert.equal(gearSets(gear).counts.caravan,4);
     const clothing=gear.filter(g=>!g.slot.endsWith("-hand"));
     assert.equal(activeGearTotals(clothing.slice(0,2),role).bonus,undefined);
     assert.equal(clothing.length,3);
     assert.deepEqual(activeGearTotals(clothing,role).bonus,{hp:15,mp:10});
   }
 }
});

test("G7.95 class headwear and independent quiver contribute to Caravan combat and bonuses",()=>{
 const p=(slot:string,itemTypeId:string)=>({slot,itemTypeId,quality:rollForestQuality(itemTypeId,itemTypeId,()=>0)!});
 for(const [role,head,primary,secondary,stat] of [
  ["warrior","cc-guard-helm","cc-saber","cc-wall","str"],
  ["mage","cc-guard-hat","cc-staff","cc-book","int"],
  ["archer","cc-guard-hood","cc-bow","cc-guard-quiver","dex"],
 ] as const){
  assert.equal(activeGearTotals([p("head",head)],role).stats[stat],4);
  for(const other of ["warrior","mage","archer"] as const)if(other!==role)assert.equal(activeGearTotals([p("head",head)],other).stats[stat],0);
  const hands=[p("right-hand",primary),p("left-hand",secondary)];
  assert.equal(gearSets(hands,"caravan",role).active,null);
  const three=[...hands,p("head",head),p("body","cc-coat")];
  assert.equal(gearSets(three.slice(0,3),undefined,role).active,null);
  assert.deepEqual(activeGearTotals(three,role).bonus,{hp:15,mp:10});
  assert.deepEqual(activeGearTotals([...three,p("legs","cc-legs")],role).bonus,{hp:15,mp:10,damage:150,break:150});
 }
 const q=p("left-hand","cc-guard-quiver");
 assert.equal(activeGearTotals([q],"archer").hp,22);
 assert.equal(activeGearTotals([q],"mage").hp,0);
 assert.equal(activeGearTotals([q],"warrior").hp,0);
 assert.equal(activeGearTotals([p("right-hand","cc-bow"),q],"archer").atk,24);
 assert.equal(activeGearTotals([p("right-hand","cc-bow")],"archer").atk,24);
});
test("G7.95 real room: new helmet kill, collect, equip and respawn",{skip:!CAMP_OPEN},async()=>{
 const dir=mkdtempSync(path(tmpdir(),"forest-room-"));
 const services=createDurableServices(path(dir,"room.sqlite"),{sqlite:{checkpointWorker:false}});
 const key="forest-trial-warrior";
 const {playerId}=await services.save.loadOrCreatePlayer(key,"Hunter");
 await services.world.setLastMap(playerId,CARAVAN_CAMP.id);
 const server=await bootFreePort(createServer(services));
 try{
   // (G6.109) rollDrops rolls twice: which row, then whether that row survives the lower rate. The second roll always keeps the helmet here.
   configureFieldRoom({manualClock:{t:1_000_000},random:()=>{if(/at rollDrops /.test(new Error().stack!.split("\n")[2]??""))return 0;const ds=fieldDrops(CARAVAN_CAMP.id,CAMP_TYPES.find(t=>t.typeId==="hollow.camp-red-bluff-bison.30")??CAMP_TYPES.find(t=>t.typeId.includes("red-bluff-bison"))!);const at=ds.findIndex(d=>d.itemTypeId==="cc-guard-helm");return ds.slice(0,at).reduce((s,d)=>s+d.chance,0)+ds[at]!.chance/2},monsterBreak:true,monsterPack:null});
   // (G6.95 รอบ 2) วัวผาแดง 30-1 อยู่ในฝูงแล้ว: ปิดการช่วยกันสู้ (G6.93) เทสต์นี้ดูของดรอปของมอนตัวเดียว
   const room=await server.createRoom(ROOM_CAMP,{}) as unknown as FieldRoom;
   const a=await join(server,room,key,"Hunter");
   const p=room.state.players.get(a.sessionId)!;
   p.level=30;
   assert.equal(room.state.monsters.size,38+farmCrowdPlans(CARAVAN_CAMP.id).length); // G6.78 จุดเดิมของ Codex + จุดเพิ่มแมพฟาร์ม
   // (G6.95 รอบ 2) ตีปกติโดนวัวข้างๆ ในฝูงด้วย (G3.9 กวาดเป็นกรวย) ตัวที่โดนตีสู้กลับ: เลือดผู้ทดสอบสูงพอให้อยู่ถึงตอนเก็บของ
   p.maxHp=100_000;
   const m=room.monster("hollow.camp-red-bluff-bison.30-1")!;
   m.state.hp=1; // Isolate the authoritative reward/pickup/equip flow from combat balance.
   let broke=false;
   for(let attack=0;attack<40&&m.alive;attack++){
     p.hp=p.maxHp; // (G3.7) no automatic revive any more: the level 1 health of this player must last the whole fight
     p.x=m.state.x+48;p.y=m.state.y;
     await sendAndWait(room,a,C2S.attack,{requestId:newRequestId(),kind:"basic",targetId:m.id,aimX:m.state.x,aimY:m.state.y});
     for(let n=0;n<36;n++){room.advance(25);if(m.state.stunUntil>room.now)broke=true;}
   }

   assert.equal(m.alive,false);
   assert.equal(room.state.drops.size,1);
   const drop=[...room.state.drops.values()][0]!;
   p.x=drop.x;p.y=drop.y;
   await sendAndWait(room,a,C2S.pickup,{requestId:newRequestId(),dropId:drop.id});
   const bag=await services.save.getInventory(playerId);
   const hat=bag.find(i=>i.itemTypeId==="cc-guard-helm")!;
   assert.ok(hat.quality);
   await sendAndWait(room,a,C2S.equip,{requestId:newRequestId(),stackId:hat.stackId});
   assert.ok((await services.equipment.getEquipped(playerId)).some(w=>w.itemTypeId===hat.itemTypeId));
   for(let n=0;n<PACK_RETURN.capMs/25+20;n++)room.advance(25); // (G6.156) เพื่อนในฝูงยังอยู่ ตัวที่ตายรอไม่เกินนี้
   assert.ok(m.alive && m.state.shield===m.def.shield?.max);
 }finally{resetFieldRoomConfig();await server.cleanup();await server.shutdown();await services.save.close();rmSync(dir,{recursive:true,force:true});}
});
