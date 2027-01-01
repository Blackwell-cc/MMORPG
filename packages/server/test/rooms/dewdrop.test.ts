import { test } from "node:test";
import assert from "node:assert/strict";
import { C2S } from "@upclass/shared";
import { DEW_ID, DEW_HOME, dewBudget, rollDewLoot } from "@upclass/shared/data/dewdrop.ts";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import { createDurableServices } from "../../src/persistence/index.ts";
import { OAK_ID } from "@upclass/shared/data/oakheart.ts";
import { DEW_OPEN } from "@upclass/shared/data/dewdrop.ts";
import { calendarFor, dewdropFor, MiniPracticeCalendar } from "../../src/rooms/oakheart.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, until } from "./helpers.ts";

test("Dewdrop • the practice gate has a short, clear approach",()=>{
  const gate=MEADOW_01.links!.find(v=>v.id==="town-gate")!.arrive!;
  const world=compileCollision(MEADOW_01);
  const dx=DEW_HOME.x-gate.x,dy=DEW_HOME.y-gate.y;
  assert.ok(Math.hypot(dx,dy)<320 && dx<0 && dy<0);
  for(let i=0;i<=100;i++)assert.ok(!isBlocked(world,gate.x+dx*i/100,gate.y+dy*i/100,40));
});

test("Dewdrop • one hand item at most, independent materials, scaling cap",()=>{
  assert.equal(dewBudget(10).maxHp,20000);
  let hands=0;
  for(let j=0;j<1000;j++){
    const loot=rollDewLoot(()=>(j+.5)/1000,100);
    const hand=loot.filter(v=>/^(weapon\.|offhand\.|yl-)/.test(v.id));
    assert.ok(hand.length<=1);
    hands+=hand.length;
    assert.ok(loot.some(v=>v.id==="mat.slime-jelly" && v.qty>=3 && v.qty<=5));
  }
  assert.equal(hands,240);
  assert.equal(rollDewLoot(()=>0,0).length,0);
});

test("Dewdrop • field combat, both patterns, bystander, reward and one hour cooldown",async()=>{
  const server=await bootFreePort(createServer(createMemoryServices()));
  try{
    const cal=new MiniPracticeCalendar("dew");
    const {room}=await makeRoom(server,{slimes:[],spawn:{x:DEW_HOME.x+95,y:DEW_HOME.y},
      collision:compileCollision(MEADOW_01),meadowMiniCalendar:cal,monsterBreak:true,random:()=>.5});
    const a=await join(server,room,"dew-test-active","One");
    const b=await join(server,room,"dew-test-watcher","Two");
    room.advance(100);
    const boss=room.monster(DEW_ID)!;
    const p=room.state.players.get(a.sessionId)!,watcher=room.state.players.get(b.sessionId)!;
    const before=watcher.hp;
    Object.assign(p,{level:10,hp:500,maxHp:500});
    const swing=async(targetId?:string)=>{
      await sendAndWait(room,a,C2S.attack,{requestId:newRequestId(),kind:"basic",aimX:DEW_HOME.x,aimY:DEW_HOME.y,targetId});
      room.advance(450);
    };
    await swing();
    assert.equal(boss.damageBy.size,0);
    await swing(DEW_ID);
    assert.ok(boss.state.hp<12500);
    assert.equal(boss.attack?.move.moveId,"dew.ripple");
    room.advance(1400);
    assert.ok(p.hp<500);
    room.advance(2400);
    assert.equal(boss.attack?.move.moveId,"dew.dash");
    room.advance(1800);
    assert.equal(watcher.hp,before);
    assert.equal(boss.attack,null);
    // Shorten only this test. The killing blow and rewards go through FieldRoom.
    Object.assign(p,{x:boss.state.x-65,y:boss.state.y});
    boss.state.hp=1;boss.state.shield=0;
    await sendAndWait(room,a,C2S.attack,{requestId:newRequestId(),kind:"basic",aimX:boss.state.x,aimY:boss.state.y,targetId:DEW_ID});
    room.advance(450);
    assert.equal(boss.alive,false);
    await until(()=>a.rewards.length===1,"private reward");
    assert.equal(b.rewards.length,0);
    assert.ok([...room.state.drops.values()].some(v=>v.itemTypeId==="mat.slime-jelly"));
    assert.ok(cal.data.next-room.now>3599000);
    cal.tickHourly(cal.data.next-1);assert.ok(!cal.data.visit);
    cal.tickHourly(cal.data.next);assert.ok(cal.data.visit);
  }finally{resetFieldRoomConfig();await server.cleanup();await server.shutdown();}
});

test("Dewdrop • two bosses coexist in the real Meadow with independent targeting and cooldowns",{skip:!DEW_OPEN},async()=>{
  const services=createMemoryServices();
  const server=await bootFreePort(createServer(services));
  try{
    const {room,clock}=await makeRoom(server,{slimes:[],spawn:{x:DEW_HOME.x+90,y:DEW_HOME.y},
      collision:compileCollision(MEADOW_01),monsterBreak:true});
    const player=await join(server,room,"dew-coexist-test","Solo");
    const cal=dewdropFor(services),main=calendarFor(services);
    assert.equal(cal,dewdropFor(services));
    assert.ok(main.defeat(clock.t,room.roomId,()=>0));
    room.advance(60100);
    const oak=room.monster(OAK_ID)!,mini=room.monster(DEW_ID)!;
    assert.ok(oak.alive && mini.alive);
    assert.notEqual(cal.data.visit?.id,main.data.visit?.id);
    const majorId=main.data.visit!.id;
    Object.assign(room.state.players.get(player.sessionId)!,{x:mini.state.x+90,y:mini.state.y});
    mini.state.hp=1;mini.state.shield=0;
    await sendAndWait(room,player,C2S.attack,{requestId:newRequestId(),kind:"basic",aimX:mini.state.x,aimY:mini.state.y,targetId:DEW_ID});
    room.advance(2100);
    assert.equal(room.monster(DEW_ID),undefined);
    assert.ok(cal.data.next>clock.t+3597000);
    assert.ok(oak.alive && !oak.damageBy.size);
    assert.equal(main.data.visit!.id,majorId);
    main.finish(clock.t);
    assert.notEqual(main.data.next,cal.data.next);
  }finally{resetFieldRoomConfig();await server.cleanup();await server.shutdown();}
});

test("Dewdrop • SQLite restart, older world saves and exact one-hour boundary",async()=>{
  const dir=mkdtempSync(path(tmpdir(),"dew-world-"));
  const open=()=>createDurableServices(path(dir,"world.sqlite"),{sqlite:{checkpointWorker:false}});
  let services=open();
  try{
    const now=1800000000000;
    const oak=calendarFor(services);
    oak.defeat(now,"east",()=>0);
    const oldId=oak.data.visit!.id;
    const mini=dewdropFor(services);
    mini.tickHourly(now);
    assert.ok(mini.data.visit);
    mini.finish(now+12000);
    oak.engage(now+60000);
    const next=now+12000+3600000;
    await services.save.close();services=open();
    const restored=dewdropFor(services);
    assert.equal(restored.data.next,next);
    assert.equal(calendarFor(services).data.visit?.id,oldId);
    restored.tickHourly(next-1);assert.equal(Boolean(restored.data.visit),false);
    restored.tickHourly(next);
    const id=restored.data.visit?.id;
    assert.ok(id);
    restored.tickHourly(next+3600000);
    assert.equal(restored.data.visit?.id,id);
    calendarFor(services).finish(next+1);
    await services.save.close();services=open();
    assert.equal(dewdropFor(services).data.visit?.id,id);
    assert.equal(calendarFor(services).data.next,next+3600001);
  }finally{await services.save.close();rmSync(dir,{recursive:true,force:true});}
});
