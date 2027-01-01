import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { rollAccessoryQuality, rollForestQuality } from "@upclass/shared/data/meadow-quality.ts";
import { GUARDIAN_GEAR, GUARDIAN_LOOT } from "@upclass/shared/data/guardian.ts";
import { activeGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { HOLLOWWOOD_01 } from "@upclass/shared/data/maps.ts";
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import { OakBrain, OakCalendar, calendarFor } from "../../src/rooms/oakheart.ts";
import { createDurableServices } from "../../src/persistence/index.ts";

import {C2S} from "@upclass/shared";
import {HOLLOWWOOD_OPEN} from "@upclass/shared/data/west-access.ts";
import {ROOM_HOLLOWWOOD} from "@upclass/shared/data/world.ts";
import {equipmentClassOf,activeEquipment,handsAllowCast} from "@upclass/shared/data/equipment.ts";
import {gearSets} from "@upclass/shared/rules/gear-sets.ts";
import {isInArea} from "@upclass/shared/rules/geometry.ts";
import {bootFreePort} from "./boot-free-port.ts";
import {createServer} from "../../src/app.ts";
import {configureFieldRoom,resetFieldRoomConfig} from "../../src/rooms/config.ts";
import {join as enter,newRequestId,sendAndWait} from "./helpers.ts";
import type {FieldRoom} from "../../src/rooms/FieldRoom.ts";

test("Guardian V2 • four slots, one weapon per role, Cleric shares Mage equipment",()=>{
  for(const role of ["warrior","mage","archer","assassin",equipmentClassOf({clericTrial:true})] as const){
    const worn=GUARDIAN_GEAR.filter(g=>activeEquipment(g.slot,g.id,role)).map(g=>({itemTypeId:g.id,slot:g.slot}));
    assert.equal(worn.length,5);
    assert.equal(gearSets(worn).counts.guardian,5); // G7.193 จี้เป็นส่วนที่ 5
    assert.equal(gearSets(worn.filter(x=>x.slot!=="right-hand")).counts.guardian,4);
  }
  assert.equal(equipmentClassOf({clericTrial:true}),"cleric");
  const pair=new Map([["right-hand","guardian-staff"],["left-hand","hw-mossring-book"]]);
  assert.ok(handsAllowCast({mageTrial:true},pair));
  assert.ok(handsAllowCast({clericTrial:true},pair));
  assert.ok(!handsAllowCast({archerTrial:true},pair));
  assert.ok(!handsAllowCast({},pair));
  pair.set("left-hand","hw-slate-shield");
  assert.ok(!handsAllowCast({clericTrial:true},pair));
  assert.equal(GUARDIAN_LOOT.filter(g=>g.id==="guardian-staff").length,1);
  assert.equal(GUARDIAN_LOOT.filter(g=>g.id==="guardian-dagger").length,1);
});
test("Guardian • annulus, double mark, cooldown and arena",()=>{
  const a={shape:"circle" as const,x:0,y:0,radius:260,innerRadius:158};
  assert.equal(isInArea(a,130,0,10),false);
  assert.equal(isInArea(a,166,0,10),true);
  assert.equal(isInArea({...a,radius:100,innerRadius:0,second:{x:410,y:0}},420,0,10),true);
  assert(!isBlocked(compileCollision(HOLLOWWOOD_01),2940,2140,60));
  const world=new OakCalendar(undefined,true);
  for(let n=0;n<180;n++)assert(!world.defeat(n*60000,"r",()=>.0041));
  assert(world.defeat(180*60000,"r",()=>.0119));
});
test("Guardian • Hollowwood live room attack, kill, private drop and collect",{skip:!HOLLOWWOOD_OPEN},async()=>{
 const dir=mkdtempSync(join(tmpdir(),"guardian-room-"));
 const services=createDurableServices(join(dir,"room.sqlite"),{sqlite:{checkpointWorker:false}});
 const key="guardian-test-user";
 const {playerId}=await services.save.loadOrCreatePlayer(key,"Hunter");
 await services.world.setLastMap(playerId,HOLLOWWOOD_01.id);
 const server=await bootFreePort(createServer(services));
 try{
   const clock={t:1_000_000};
   configureFieldRoom({manualClock:clock,random:()=>.00045,monsterBreak:true,monsterPack:null,arrivalGuardMs:0});
   const room=await server.createRoom(ROOM_HOLLOWWOOD,{}) as unknown as FieldRoom;
   const a=await enter(server,room,key,"Hunter");
   const p=room.state.players.get(a.sessionId)!;
   const world=calendarFor(services,true);
   assert(world.defeat(clock.t,room.roomId,()=>0));
   room.advance(60010);
   const boss=room.monster("guardian-hollowwood")!;
   assert(boss instanceof OakBrain);
   assert.equal(boss.state.hp,210000);assert.equal(boss.state.shield,32000);
   p.level=25;
   const attack=async()=>{
    p.x=boss.state.x+75;p.y=boss.state.y;
    p.hp=p.maxHp;
    await sendAndWait(room,a,C2S.attack,{requestId:newRequestId(),kind:"basic",targetId:boss.id,aimX:boss.state.x,aimY:boss.state.y});
    for(let i=0;i<36;i++)room.advance(25);
   };
   await attack();
   assert(boss.state.shield<32000);
   boss.state.shield=0;boss.state.hp=1;
   await attack();
   assert(!boss.alive);
   const drops=[...room.state.drops.values()].filter(d=>d.itemTypeId.startsWith("guardian-"));
   assert.equal(drops.length,12);
   const d=drops.find(d=>d.itemTypeId==="guardian-crown")!;
   p.x=d.x;p.y=d.y;
   await sendAndWait(room,a,C2S.pickup,{requestId:newRequestId(),dropId:d.id});
   const item=(await services.save.getInventory(playerId)).find(i=>i.itemTypeId===d.itemTypeId)!;
   assert(item.quality);
   await sendAndWait(room,a,C2S.equip,{requestId:newRequestId(),stackId:item.stackId});
   assert((await services.equipment.getEquipped(playerId)).some(w=>w.itemTypeId===d.itemTypeId));
 }finally{resetFieldRoomConfig();await server.shutdown();await services.save.close();rmSync(dir,{recursive:true,force:true});}
});

test("Guardian • exclusive drops, exchange, accessory, gear options and calendar survive SQLite restart",async()=>{
  const dir=mkdtempSync(join(tmpdir(),"oak-"));
  const open=()=>createDurableServices(join(dir,"test.sqlite"),{sqlite:{checkpointWorker:false}});
  let s=open();
  try{
    const {playerId}=await s.save.loadOrCreatePlayer("account.demo.1","One");
    const other=await s.save.loadOrCreatePlayer("account.demo.2","Two");
    assert.equal(s.oak!.account(playerId),s.oak!.account(other.playerId));
    const world=new OakCalendar(s.oak);
    world.defeat(0,"r",()=>0);
    world.finish(300);
    new OakCalendar(s.oak,true).finish(500);
    assert.equal(GUARDIAN_LOOT.length,12);
    assert.equal(GUARDIAN_LOOT.find(i=>i.id==="guardian-pendant")!.chancePct,.05);
    const take=async(id:string,qty:number)=>{
      const quality=rollAccessoryQuality(id,randomUUID(),()=>.94)??rollForestQuality(id,randomUUID(),()=>.94); // .94 = ฟ้า 2 ออปชันในทั้งสองตาราง (G7.193)
      const [d]=s.loot.spawnDrops({monsterId:"guardian-slime",topDamagePlayerId:playerId,x:1,y:1,now:1,
        drops:[{itemTypeId:id,qty,exclusive:true,...(quality&&{quality})}]});
      const claim=(pid:string)=>s.loot.pickup({playerId:pid,playerX:1,playerY:1,requestId:randomUUID(),dropId:d!.dropId,now:2});
      assert.equal((await claim(other.playerId)).ok,false);
      const res=await claim(playerId);
      assert.ok(res.ok && res.stack);
      assert.equal((await claim(playerId)).ok,false);
      return res.stack.stackId;
    };
    const equip=async(stackId:string,level:number)=>s.equipment.answer({requestId:randomUUID(),playerId,kind:"equip",level,role:"warrior",stackId,dead:false});
    for(const g of GUARDIAN_GEAR.filter(g=>!g.kind||g.kind==="sword")){
      const stack=await take(g.id,1);
      assert.equal((await equip(stack,24)).ok,false);
      assert.ok((await equip(stack,25)).ok);
    }
    await take("guardian-core",6);
    await take("guardian-fungus",1);
    for(const itemTypeId of ["guardian-legs","guardian-hp"]){
      const input={playerId,npcId:"potion-seller",requestId:randomUUID(),qty:1,itemTypeId};
      const result=await s.items.brew(input);
      assert.equal(typeof result,"object");
      assert.deepEqual(await s.items.brew(input),result);
    }
    await s.save.close();s=open();
    assert.equal(new OakCalendar(s.oak).data.next,3600300);
    assert.equal(new OakCalendar(s.oak,true).data.next,3600500);
    const worn=await s.equipment.getEquipped(playerId);
    assert.equal(worn.length,5);
    assert.ok(worn.every(w=>w.quality?.options.length===2));
    const basic=worn.map(({itemTypeId,slot,quality})=>({itemTypeId,slot,quality:{...quality!,grade:"common" as const,options:[]}}));
    assert.deepEqual(activeGearTotals(basic,"warrior").bonus,{crit:150,guard:125,damage:125,break:200});
    assert.equal(activeGearTotals(basic,"warrior").stats.vit,16);
    assert.ok((await s.equipment.answer({playerId,requestId:randomUUID(),kind:"unequip",slot:"accessory-1",level:25,role:"warrior",dead:false})).ok);
    const bag=await s.save.getInventory(playerId);
    assert.ok(bag.some(i=>i.itemTypeId==="potion.hp-m"));
    assert.ok(bag.some(i=>i.itemTypeId==="guardian-legs" && i.quality));
  }finally{await s.save.close();rmSync(dir,{recursive:true,force:true});}
});
