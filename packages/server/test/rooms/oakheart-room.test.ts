import { test } from "node:test";
import assert from "node:assert/strict";
import { C2S } from "@upclass/shared";
import { bootFreePort } from "./boot-free-port.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { calendarFor } from "../../src/rooms/oakheart.ts";
import { join, makeRoom, newRequestId, sendAndWait, until } from "./helpers.ts";

test("Oakheart • actual field attack, two eligible players, one bystander, personal drops and no repeat",async()=>{
  const services=createMemoryServices();
  const server=await bootFreePort(createServer(services));
  try{
    const {room,clock}=await makeRoom(server,{slimes:[],spawn:{x:852,y:1830}});
    const a=await join(server,room,"oakheart-player-1","One");
    const b=await join(server,room,"oakheart-player-2","Two");
    const other=await join(server,room,"oakheart-player-3","Three");
    const world=calendarFor(services);
    world.defeat(clock.t,room.roomId,()=>0);
    room.advance(59000);assert.equal(room.monster("oakheart-slime"),undefined);
    room.advance(1100);
    const king=room.monster("oakheart-slime")!;
    assert.equal(king.state.hp,165000);
    assert.equal(king.state.shield,27000);
    const swing=async(p:typeof a,targetId?:string)=>{
      await sendAndWait(room,p,C2S.attack,{requestId:newRequestId(),kind:"basic",aimX:895,aimY:1830,targetId});
      room.advance(450);
    };
    await swing(a);
    assert.equal(king.damageBy.size,0);
    await swing(a,king.id);
    assert.ok(king.state.hp<165000 && king.state.shield<27000);
    const watcher=room.state.players.get(other.sessionId)!;
    const before=watcher.hp;
    const active=room.state.players.get(a.sessionId)!;
    const activeHp=active.hp;
    assert.equal(king.state.maxHp,165000);
    room.advance(1550);
    assert.equal(watcher.hp,before);
    assert.ok(active.hp<activeHp);
    // Only the isolated test room shortens the last phase.
    king.state.hp=1;king.state.shield=0;
    await swing(b,king.id);
    assert.equal(king.alive,false);
    await until(()=>a.rewards.length===1 && b.rewards.length===1,"shared victory");
    assert.equal(other.rewards.length,0);
    const fragments=[...room.state.drops.values()].filter(r=>r.itemTypeId==="oakheart-fragment");
    assert.equal(fragments.length,2);
    assert.equal(new Set(fragments.map(d=>d.priorityOwnerId)).size,2);
    assert.equal(world.data.visit,undefined);
    room.advance(2500);
    assert.equal(room.monster(king.id),undefined);
    assert.equal(b.rewards.length,1);
  }finally{resetFieldRoomConfig();await server.cleanup();await server.shutdown();}
});

test("Oakheart V4 • two Warrior shield bashes deal damage but share one stun window", async()=>{
  const services=createMemoryServices();
  const server=await bootFreePort(createServer(services));
  try{
    const {room,clock}=await makeRoom(server,{slimes:[],spawn:{x:852,y:1830}});
    const a=await join(server,room,"oak-bash-first","One");
    const b=await join(server,room,"oak-bash-second","Two");
    calendarFor(services).defeat(clock.t,room.roomId,()=>0);
    room.advance(60100);
    const king=room.monster("oakheart-slime")!;
    const bash=async(p:typeof a)=>{
      (room as any).runtimes.get(p.sessionId).growth.record.skillsLearned["warrior.bash"]=2;
      await sendAndWait(room,p,C2S.attack,{requestId:newRequestId(),kind:"skill",skillId:"warrior.bash",
        aimX:895,aimY:1830,targetId:king.id});
      room.advance(350);
      await until(()=>p.actions.some(e=>e.moveId==="warrior.bash" && e.actorId===p.sessionId),"bash");
      const action=p.actions.find(e=>e.moveId==="warrior.bash" && e.actorId===p.sessionId)!;
      await until(()=>p.hits.some(h=>h.actionId===action.actionId),"bash landed");
      const hit=p.hits.find(h=>h.actionId===action.actionId)!;
      assert.ok(hit.damage>0);
      assert.equal(hit.stunUntil,king.state.stunUntil);
      return action.startedAt;
    };
    const start=await bash(a);
    const untilFirst=king.state.stunUntil;
    assert.equal(untilFirst-start,302+400);
    await bash(b);
    assert.equal(king.state.stunUntil,untilFirst);
    room.advance(100);
    assert.equal(king.state.stunUntil,0);
    assert.notEqual(king.state.mode,"stunned");
  }finally{resetFieldRoomConfig();await server.cleanup();await server.shutdown();}
});
