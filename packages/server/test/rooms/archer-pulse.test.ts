import {test} from "node:test";
import assert from "node:assert/strict";
import { C2S, FIRST_MAP } from "@upclass/shared";
import { ARCHER_PIERCE, PIERCE, PULSE, VOLLEY, WING, pulseInterval, pulseMp } from "@upclass/shared/data/archer.ts";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { playtestOn } from "../../src/playtest.ts";
import { countPulse, startPulse } from "../../src/rooms/archer-pulse.ts";
import { PlayerState } from "../../src/rooms/state.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { playtestIdentity } from "../../src/rooms/mage.ts";
import { setTrialClasses } from "../../src/trial-classes.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { ninePoints, makeRoom, watch, newRequestId, sendAndWait, until } from "./helpers.ts";

test("Hunter Pulse in normal class selection with SQLite, no playtest starter grant", async t=>{
  assert.equal(playtestOn(),false);
  // (G5.111) five ranks, each one returns more MP per set than the one before
  assert.deepEqual([0,1,2,3,4,5].map(r=>[pulseInterval(r),pulseMp(r)]),[[0,0],[4,1],[4,2],[3,2],[3,3],[2,3]]);
  setTrialClasses(true);
  const services=createDurableServices(":memory:",{sqlite:{checkpointWorker:false}});
  const server=await bootFreePort(createServer(services));
  t.after(async()=>{
    setTrialClasses(false);
    resetFieldRoomConfig();
    await server.cleanup();
    await server.shutdown();
    await services.save.close();
  });
  const opts={playerKey:"pulse-archer-01",name:"Pulse",archerTrial:true};
  const {playerKey}=playtestIdentity(opts.playerKey,opts);
  const {playerId}=await services.save.loadOrCreatePlayer(playerKey,opts.name);
  const reward=(level:number)=>services.save.applyKillReward({
    rewardId:newRequestId(),playerId,expGained:0,newLevel:1,newExp:0,newJobLevel:level,newJobExp:0,
  });
  await reward(9);
  const {room}=await makeRoom(server,{
    spawn:{x:1000,y:800},slimes:[1250,1300,1350].map(x=>({x,y:800})),
    sight:emptyCollisionWorld(FIRST_MAP.width,FIRST_MAP.height),
  });
  for(const id of ["slime-1","slime-2","slime-3"]) {
    const m=room.monster(id)!;
    m.state.hp=1000;
    m.stun(room["now"]+20000);
  }
  const join=async()=>{
    const p=watch(await server.sdk.joinById(room.roomId,opts));
    await until(()=>p.growths.length>0);
    return p;
  };
  const observer=watch(await server.sdk.joinById(room.roomId,{playerKey:"pulse-viewer-01",name:"Watcher"}));
  const p=await join();
  assert.equal(p.growths[0]!.skillPoints,9); // (G4.60) แต้มเท่ากับ Job Lv
  ninePoints(room["runtimes"].get(p.sessionId)!.growth); // ชีพจรใช้ 16 แต้ม: เทสต์นี้ตรวจตัวท่า ไม่ใช่จำนวนแต้ม
  const ranks={[VOLLEY.id]:5,[PIERCE.id]:5,[WING.id]:5,[PULSE.id]:1};
  await sendAndWait(room,p,C2S.learnSkills,{ranks,requestId:newRequestId()});
  await until(()=>p.growths.at(-1)?.skillRanks[PULSE.id]===1);
  const fire=async(who:typeof p)=>{
    const n=who.hits.length;
    await sendAndWait(room,who,C2S.attack,{requestId:newRequestId(),kind:"skill",skillId:PIERCE.id,targetId:"slime-1",aimX:1300,aimY:800});
    room.advance(ARCHER_PIERCE.cooldownMs+50);
    await until(()=>who.hits.length>=n+3);
  };
  await fire(p);
  const rt=room["runtimes"].get(p.sessionId)!;
  assert.equal(rt.pulse?.count,1);
  await p.sdk.leave();
  await until(()=>!room.state.players.has(p.sessionId));
  await reward(10);
  const back=await join();
  assert.equal(back.growths[0]!.skillRanks[PULSE.id],1);
  assert.equal(back.growths[0]!.skillPoints,0); // ลงไปเกิน Job 10 แล้ว เหลือไม่ติดลบ
  const now=room["runtimes"].get(back.sessionId)!;
  ninePoints(now.growth);
  assert.ok(!now.pulse);
  await fire(back);
  await sendAndWait(room,back,C2S.learnSkills,{ranks:{[PULSE.id]:3},requestId:newRequestId()});
  await until(()=>back.growths.at(-1)?.skillRanks[PULSE.id]===3);
  assert.equal(now.pulse,undefined);
  for(let i=0;i<3;i++) await fire(back);
  assert.deepEqual(back.hits.flatMap(h=>h.hunterPulse?[h.hunterPulse]:[]).map(h=>[h.count,h.every,h.mp]),
    [[1,4,0],[1,3,0],[2,3,0],[3,3,2]]);
  assert.equal(room["runtimes"].get(observer.sessionId)!.pulse,undefined);
});

test("Hunter Pulse rank 5 counts overlapping casts independently and cannot reuse an old bow series",()=>{
  const owner={state:new PlayerState()};
  owner.state.archerTrial=true;
  owner.state.hp=100;
  const shot=()=>({pulse:startPulse(owner,5)});
  const first=shot(), second=shot(), stale=shot();
  for(const cast of [first,second]) {
    for(const target of ["a","a","b","b"]) assert.equal(countPulse(owner,cast,target),undefined);
  }
  assert.deepEqual(countPulse(owner,second,"c"),{count:1,every:2,mp:3});
  assert.equal(countPulse(owner,second,"d"),undefined);
  assert.deepEqual(countPulse(owner,first,"d"),{count:2,every:2,mp:3});
  owner.state.gear.set("left-hand","new-bow");
  const fresh=shot();
  for (const target of ["a","b","c"]) assert.equal(countPulse(owner,stale,target),undefined);
  for (const target of ["a","b"]) assert.equal(countPulse(owner,fresh,target),undefined);
  assert.deepEqual(countPulse(owner,fresh,"c"),{count:1,every:2,mp:3});
});
