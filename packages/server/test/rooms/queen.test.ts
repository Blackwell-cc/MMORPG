import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { rollAccessoryQuality, rollForestQuality } from "@upclass/shared/data/meadow-quality.ts";
import { QUEEN_GEAR, QUEEN_LOOT, QUEEN_HOME, QUEEN_MOVES } from "@upclass/shared/data/queen.ts";
import { activeGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { FOREST_STAIRS } from "@upclass/shared/data/maps.ts";
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import { OakBrain, OakCalendar, calendarFor } from "../../src/rooms/oakheart.ts";
import { createDurableServices } from "../../src/persistence/index.ts";

import {C2S} from "@upclass/shared";
import {QUEEN_OPEN} from "@upclass/shared/data/west-access.ts";
import {ROOM_STAIRS} from "@upclass/shared/data/world.ts";
import {activeEquipment} from "@upclass/shared/data/equipment.ts";
import {gearSets} from "@upclass/shared/rules/gear-sets.ts";
import {applyShieldHit} from "@upclass/shared/rules/monster-shield.ts";
import {bootFreePort} from "./boot-free-port.ts";
import {createServer} from "../../src/app.ts";
import {configureFieldRoom,resetFieldRoomConfig} from "../../src/rooms/config.ts";
import {join as enter,newRequestId,sendAndWait,until} from "./helpers.ts";
import type {FieldRoom} from "../../src/rooms/FieldRoom.ts";


import {queenContact,queenAim} from "../../src/rooms/queen.ts";
import {readFileSync} from "node:fs";

test("Queen • all roles, independent hands, tiers, ring and approved rates",()=>{
 const loot=JSON.parse(readFileSync(new URL("../../../../previews/forest-stairs-loot/loot.json",import.meta.url),"utf8"));
 assert.deepEqual(QUEEN_LOOT,loot.items.map(({id,qty,chancePct}:typeof QUEEN_LOOT[number])=>({id,qty,chancePct})));
 for(const role of ["warrior","mage","cleric","archer","assassin"] as const){
   const worn=QUEEN_GEAR.filter(i=>activeEquipment(i.slot,i.id,role)).map(i=>({itemTypeId:i.id,slot:i.slot}));
   assert.equal(worn.length,role==="assassin"?6:5,role);
   const parts=worn.filter(i=>!["accessory-1","left-hand"].includes(i.slot));
   assert.equal(gearSets(worn).counts.sunscythe,5); // G7.193 แหวนเป็นส่วนที่ 5
   assert.equal(gearSets(worn.filter(i=>i.slot!=="right-hand")).counts.sunscythe,4);
   assert.equal(activeGearTotals(worn,role).breakWindowPct,5);
   assert.equal(activeGearTotals(parts.slice(0,2),role).bonus,undefined);
   assert.deepEqual(activeGearTotals(parts.slice(0,3),role).bonus,{crit:100});
   assert.deepEqual(activeGearTotals(parts,role).bonus,{crit:100,break:250});
   assert.deepEqual(activeGearTotals(worn,role).bonus,{crit:100,break:250,damage:175});
 }
 for(const item of QUEEN_GEAR.filter(g=>g.slot!=="accessory-1")){
   // แหวนทอย 5 เกรด ตรวจใน shared/test/rules/accessories.test.ts
   for(const [i,n] of [.599,.60,.85].entries()){
     const q=rollForestQuality(item.id,randomUUID(),()=>n)!;
     assert.equal(q.options.length,i);
     assert.equal(new Set(q.options.map(o=>o.id)).size,i);
   }
 }
});

test("Queen • one roll per active minute, escalating odds, no overlapping encounters",()=>{
 const w=new OakCalendar(undefined,false,true);
 for(let i=0;i<180;i++){
   assert(!w.defeat(i*60000,"room",()=>.00351));
   assert(!w.defeat(i*60000+1,"other",()=>0));
 }
 assert(w.defeat(180*60000,"room",()=>.01049));
 assert(!w.defeat(181*60000,"other",()=>0));
 const v=w.data.visit!;
 assert.equal(v.arrives,181*60000);
 assert.equal(v.ends-v.arrives,420000);
 w.engage(v.arrives);assert.equal(v.ends-v.arrives,480000);
 w.finish(v.ends);assert(!w.defeat(v.ends+3599999,"other",()=>0));
 assert(w.defeat(v.ends+3600000,"other",()=>.00349));
});

test("Queen • V3 collision, clipped charge, fixed marks, noon safe zone",()=>{
 const w=compileCollision(FOREST_STAIRS),b=QUEEN_HOME,p={x:b.x+160,y:b.y};
 assert(!isBlocked(w,b.x,b.y,68));
 for(const [index,m] of QUEEN_MOVES.entries()){
   const aim=queenAim(index,b,[["a",p]],w,b);
   assert(aim,m.id);const {area}=aim;
   assert(queenContact(area,p),m.id);
   if(index===2){
     assert.equal(area.queen.length,268);
     assert(!queenContact(area,p,0,48));
     assert(queenContact(area,p,120,185));
   }
   if(index===4){assert(!queenContact(area,b));assert(!queenContact(area,{x:b.x,y:b.y+220}));}
   if(index===3){assert(!queenContact(area,{x:b.x-180,y:b.y}));}
 }
});

test("Queen • two fighters share the kill, each collects only their own drops, a watcher gets nothing", { skip: !QUEEN_OPEN }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "fsq-two-"));
  const services = createDurableServices(join(dir, "room.sqlite"), { sqlite: { checkpointWorker: false } });
  const keys = ["fsq-two-1", "fsq-two-2", "fsq-two-3"];
  const ids: string[] = [];
  for (const [i, key] of keys.entries()) {
    const { playerId } = await services.save.loadOrCreatePlayer(key, `Two${i}`);
    await services.world.setLastMap(playerId, FOREST_STAIRS.id);
    ids.push(playerId);
  }
  const server = await bootFreePort(createServer(services));
  try {
    const clock = { t: 1_000_000 };
    configureFieldRoom({ manualClock: clock, random: () => 0.00045, monsterBreak: true, monsterPack: null, arrivalGuardMs: 0 });
    const room = (await server.createRoom(ROOM_STAIRS, {})) as unknown as FieldRoom;
    const [a, b, watcher] = [await enter(server, room, keys[0]!, "Two0"), await enter(server, room, keys[1]!, "Two1"), await enter(server, room, keys[2]!, "Two2")];
    const calendar = calendarFor(services, false,true);
    assert.ok(calendar.defeat(clock.t, room.roomId, () => 0));
    room.advance(60_010);
    const boss = room.monster("queen-maple")!;
    assert(boss instanceof OakBrain);
    assert.equal(boss.state.hp,280000);
    assert.equal(boss.state.shield,42000);
    const swing = async (who: typeof a, side: number) => {
      const p = room.state.players.get(who.sessionId)!;
      p.level = 30;
      p.hp = p.maxHp;
      p.x = boss.state.x + side * 75;
      p.y = boss.state.y;
      await sendAndWait(room, who, C2S.attack, { requestId: newRequestId(), kind: "basic", targetId: boss.id, aimX: boss.state.x, aimY: boss.state.y });
      // เลือดเต็มทุกคนตลอดการสู้: ทดสอบการแบ่งรางวัล ไม่ใช่การรอดจากบอส
      for (let i = 0; i < 36; i++) {
        for (const other of room.state.players.values()) other.hp = other.maxHp;
        room.advance(25);
      }
    };
    // ต้องตีอย่างน้อย 3% ของดาเมจทั้งหมดถึงได้รางวัล: ทั้งสองคนตีจริงคนละครั้งก่อน
    const other=room.state.players.get(b.sessionId)!;
    other.x=boss.state.x-75;other.y=boss.state.y;
    await swing(a, 1);
    assert.equal(boss.state.maxHp,322000);
    assert.equal(boss.state.shieldMax,48300);
    assert(boss.attack?.area?.shape==="circle"&&boss.attack.area.queen);
    const ring=activeGearTotals([{slot:"accessory-1",itemTypeId:"fsq-ring"}],"mage").breakWindowPct;
    assert.equal(boss.shieldForHit(clock.t,ring)?.bonusPct,40);
    boss.state.shield=0;
    boss.shieldBroke(clock.t+4000);
    assert.equal(boss.attack,null);
    const sample={hp:1000,shield:0,stunUntil:clock.t+4000};
    assert.equal(applyShieldHit(sample,boss.shieldForHit(clock.t,ring),100,clock.t).dealt,145);
    assert.equal(applyShieldHit(sample,boss.shieldForHit(clock.t),100,clock.t).dealt,140);
    assert.equal(boss.shieldForHit(clock.t+4000,ring)?.bonusPct,40);
    boss.state.hp=Math.floor(boss.state.maxHp*.7);
    boss.onDamaged(ids[0]!,a.sessionId,1);
    assert.equal(boss.state.shield,48300);
    boss.state.hp=Math.floor(boss.state.maxHp*.4);
    boss.state.shield=0;
    boss.onDamaged(ids[0]!,a.sessionId,1);
    assert.equal(boss.state.shield,48300);
    await swing(b, -1);
    boss.state.shield = 0;
    boss.state.hp = 1;
    await swing(b, -1);
    assert.equal(boss.alive, false);
    await until(() => a.rewards.length === 1 && b.rewards.length === 1, "both fighters are rewarded");
    assert.equal(watcher.rewards.length, 0);

    const drops = [...room.state.drops.values()].filter((d) => d.itemTypeId.startsWith("fsq-"));
    const owners = new Set(drops.map((d) => d.priorityOwnerId));
    assert.equal(owners.size, 2, "ของแยกเป็นสองเจ้าของ");
    const mine = (owner: string) => drops.find((d) => d.priorityOwnerId === owner && d.itemTypeId === "fsq-crown")!;
    const amountOf = async (playerId: string) => (await services.save.getInventory(playerId)).filter((i) => i.itemTypeId === "fsq-crown").length;
    const grab = async (who: typeof a, dropId: string) => {
      const d = room.state.drops.get(dropId)!;
      const p = room.state.players.get(who.sessionId)!;
      p.x = d.x;
      p.y = d.y;
      await sendAndWait(room, who, C2S.pickup, { requestId: newRequestId(), dropId });
    };
    const [dropA, dropB] = [mine(ids[0]!), mine(ids[1]!)];
    assert.ok(dropA && dropB && dropA.id !== dropB.id);
    // คนดูและเพื่อนหยิบของคนอื่นไม่ได้
    await grab(watcher, dropA.id);
    await grab(b, dropA.id);
    assert.deepEqual([await amountOf(ids[0]!), await amountOf(ids[1]!), await amountOf(ids[2]!)], [0, 0, 0]);
    await grab(a, dropA.id);
    await grab(b, dropB.id);
    assert.deepEqual([await amountOf(ids[0]!), await amountOf(ids[1]!), await amountOf(ids[2]!)], [1, 1, 0]);
    // ตายแล้วไม่จ่ายซ้ำ
    room.advance(3300);
    assert(!room.monster("queen-maple"));
    assert.deepEqual([a.rewards.length, b.rewards.length], [1, 1]);
  } finally {
    resetFieldRoomConfig();
    await server.cleanup();
    await server.shutdown();
    await services.save.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("Queen • exclusive drops, exchange, accessory, gear options and calendar survive SQLite restart",{ skip: !QUEEN_OPEN },async()=>{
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
    new OakCalendar(s.oak,false,true).finish(700);
    new OakCalendar(s.oak,true).finish(500);
    assert.equal(QUEEN_LOOT.length,13);
    assert.equal(QUEEN_LOOT.find(i=>i.id==="fsq-ring")!.chancePct,.05);
    const take=async(id:string,qty:number)=>{
      const quality=rollAccessoryQuality(id,randomUUID(),()=>.94)??rollForestQuality(id,randomUUID(),()=>.94); // .94 = ฟ้า 2 ออปชันในทั้งสองตาราง (G7.193)
      const [d]=s.loot.spawnDrops({monsterId:"fsq-slime",topDamagePlayerId:playerId,x:1,y:1,now:1,
        drops:[{itemTypeId:id,qty,exclusive:true,...(quality&&{quality})}]});
      const claim=(pid:string)=>s.loot.pickup({playerId:pid,playerX:1,playerY:1,requestId:randomUUID(),dropId:d!.dropId,now:2});
      assert.equal((await claim(other.playerId)).ok,false);
      const res=await claim(playerId);
      assert.ok(res.ok && res.stack);
      assert.equal((await claim(playerId)).ok,false);
      return res.stack.stackId;
    };
    const equip=async(stackId:string,level:number)=>s.equipment.answer({requestId:randomUUID(),playerId,kind:"equip",level,role:"warrior",stackId,dead:false});
    for(const g of QUEEN_GEAR.filter(g=>!g.kind||g.kind==="sword")){
      const stack=await take(g.id,1);
      assert.equal((await equip(stack,29)).ok,false);
      assert.ok((await equip(stack,30)).ok);
    }
    await take("fsq-shard",6);
    await take("fsq-seed",1);
    for(const itemTypeId of ["fsq-legs","fsq-hp"]){
      const input={playerId,npcId:"potion-seller",requestId:randomUUID(),qty:1,itemTypeId};
      const result=await s.items.brew(input);
      assert.equal(typeof result,"object");
      assert.deepEqual(await s.items.brew(input),result);
    }
    await s.save.close();s=open();
    assert.equal(new OakCalendar(s.oak).data.next,3600300);
    assert.equal(new OakCalendar(s.oak,true).data.next,3600500);
    assert.equal(new OakCalendar(s.oak,false,true).data.next,3600700);
    const worn=await s.equipment.getEquipped(playerId);
    assert.equal(worn.length,5);
    assert.ok(worn.every(w=>w.quality?.options.length===2));
    const basic=worn.map(({itemTypeId,slot,quality})=>({itemTypeId,slot,quality:{...quality!,grade:"common" as const,options:[]}}));
    assert.deepEqual(activeGearTotals(basic,"warrior").bonus,{crit:100,break:250,damage:175});
    assert.equal(activeGearTotals(basic,"warrior").stats.vit,QUEEN_GEAR.filter(g=>!g.kind||g.kind==="sword").reduce((n,g)=>n+g.stats.vit,0));
    assert.ok((await s.equipment.answer({playerId,requestId:randomUUID(),kind:"unequip",slot:"accessory-1",level:30,role:"warrior",dead:false})).ok);
    const bag=await s.save.getInventory(playerId);
    assert.ok(bag.some(i=>i.itemTypeId==="potion.hp-m"));
    assert.ok(bag.some(i=>i.itemTypeId==="fsq-legs" && i.quality));
  }finally{await s.save.close();rmSync(dir,{recursive:true,force:true});}
});
