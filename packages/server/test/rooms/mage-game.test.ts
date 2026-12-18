import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, FIRST_MAP, type MageBoltEvent } from "@upclass/shared";
import { ARCHER_BASIC } from "@upclass/shared/data/archer.ts";
import { MAGE_BASIC, MAGE_PERIOD_MS } from "@upclass/shared/data/mage.ts";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { setPlaytest } from "../../src/playtest.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, watch, newRequestId, sendAndWait, until, type TestPlayer } from "./helpers.ts";

let server: ColyseusTestServer;
before(async () => { server = await bootFreePort(createServer()); });
afterEach(async () => {
  setPlaytest(false);
  resetFieldRoomConfig();
  await server.cleanup();
});
after(async () => {
  await server.shutdown();
});

async function enter(room: FieldRoom, mageTrial = true, playerKey = newRequestId("mage-test-player"), archerTrial = false) {
  const sdk = await server.sdk.joinById(room.roomId, {playerKey,name:"Test",mageTrial,archerTrial});
  const player = watch(sdk);
  const bolts: MageBoltEvent[] = [];
  sdk.onMessage(S2C.mageBolt,(b: MageBoltEvent)=>bolts.push(b));
  await (sdk as any).waitForInitialState();
  return Object.assign(player,{bolts});
}

async function setup() {
  setPlaytest(true);
  return makeRoom(server,{spawn:{x:1000,y:800},slimes:[{x:1410,y:800},{x:1200,y:800}],
    sight:emptyCollisionWorld(FIRST_MAP.width,FIRST_MAP.height),monsterBreak:true});
}
const cast = (room:FieldRoom,p:TestPlayer,targetId="slime-1",requestId=newRequestId())=>
  sendAndWait(room,p,C2S.attack,{requestId,kind:"basic",aimX:50,aimY:50,targetId});

test("Mage requires playtest and opt-in per player on the shared server",async()=>{
  const {room}=await setup();
  setPlaytest(false);
  assert.equal(room.state.players.get((await enter(room)).sessionId)?.mageTrial,false);
  setPlaytest(true);
  const warrior=await enter(room,false);
  assert.equal(room.state.players.get(warrior.sessionId)?.mageTrial,false);
  assert.equal(room.state.players.get((await enter(room)).sessionId)?.mageTrial,true);
  await cast(room,warrior);
  await until(()=>warrior.actions.length>0);
  assert.notEqual(warrior.actions[0]!.moveId,MAGE_BASIC.moveId);
});

test("one field, separate identities, shared target and hit results", async () => {
  const { room } = await setup();
  const key = newRequestId("one-browser");
  const warrior = await enter(room, false, key);
  const mage = await enter(room, true, key);
  assert.equal(room.state.players.size, 2);
  const target = room.monster("slime-2")!.state;
  target.x = 1090;
  const requestId = newRequestId();
  await sendAndWait(room, mage, C2S.learnSkills, { requestId, ranks: { "warrior.thrust": 1 } });
  await until(() => mage.rejected.some(r => r.requestId === requestId && r.reason === "unknown-skill"));
  await cast(room, mage, "slime-2");
  await cast(room, warrior, "slime-2");
  room.advance(950);
  const hits = (p: TestPlayer) => p.hits.filter(h => h.targetId === "slime-2");
  await until(() => hits(mage).length >= 2 && hits(warrior).length >= 2);
  assert.deepEqual(hits(mage), hits(warrior));
  const moves = new Map(mage.actions.map(a => [a.actionId, a]));
  assert.deepEqual(hits(mage).map(h => moves.get(h.actionId)?.actorId).sort(), [mage.sessionId, warrior.sessionId].sort());
  assert.deepEqual(hits(mage).map(h => moves.get(h.actionId)?.moveId).sort(), [MAGE_BASIC.moveId, "warrior.basic"]);
  assert.equal(hits(mage).at(-1)?.hpAfter, target.hp);
  assert.ok(target.shield < 42);
  assert.equal(warrior.bolts.length, 1);
  assert.deepEqual(mage.bolts, warrior.bolts);
});

test("real FieldRoom validates lock, rejects a Warrior skill and duplicate packets",async()=>{
  const {room}=await setup(),p=await enter(room);
  await sendAndWait(room,p,C2S.attack,{requestId:newRequestId(),kind:"basic",aimX:1410,aimY:800});
  await cast(room,p,"not-a-monster");
  await sendAndWait(room,p,C2S.attack,{requestId:newRequestId(),kind:"skill",aimX:1410,aimY:800});
  await until(()=>p.rejected.length===3);
  assert.equal(p.actions.length,0);
  const request=newRequestId();
  await cast(room,p,"slime-1",request);
  await cast(room,p,"slime-1",request);
  room.advance(1100);
  await until(()=>p.hits.length===1);
  assert.equal(p.bolts.length,1);
  assert.equal(p.hits[0]!.targetId,"slime-1");
  assert.equal(room.monster("slime-2")!.state.shield,42);
});

test("walking changes launch origin, two clients see the same bolt and later shield hit",async()=>{
  const {room}=await setup(),p=await enter(room),viewer=await enter(room,false);
  await sendAndWait(room,p,C2S.input,{seq:1,moveX:0,moveY:1});
  await cast(room,p);
  room.advance(400);
  assert.equal(p.bolts.length,0);
  room.advance(100);
  await until(()=>p.bolts.length===1&&viewer.bolts.length===1);
  assert.deepEqual(p.bolts,viewer.bolts);
  assert.ok(p.bolts[0]!.y>765);
  assert.equal(room.monster("slime-1")!.state.shield,42);
  await sendAndWait(room,p,C2S.dash,{seq:1,dirX:-1,dirY:0});
  room.advance(650);
  await until(()=>p.hits.length===1&&viewer.hits.length===1);
  assert.deepEqual(p.hits,viewer.hits);
  assert.ok(p.hits[0]!.absorbed!>0);
});

for(const mode of ["cancel","dash","range","gear","respawn"] as const){
  test("launch and impact validation: "+mode,async()=>{
    const {room}=await setup(),p=await enter(room);
    const me=room.state.players.get(p.sessionId)!;
    const m=room.monster("slime-1")!;
    await cast(room,p);
    room.advance(mode==="respawn"?500:300);
    if(mode==="cancel")await sendAndWait(room,p,C2S.mageCancel,{});
    if(mode==="dash")await sendAndWait(room,p,C2S.dash,{seq:1,dirX:1,dirY:0});
    if(mode==="range")me.x-=200;
    if(mode==="gear")me.gear.set("right-hand","test-melee");
    if(mode==="respawn")m.spawnSeq++;
    room.advance(1100);
    assert.equal(m.state.shield,42);
    assert.equal(p.hits.length,0);
  });
}

test("buffered cast rate and normal EXP path, no extra reward after death",async()=>{
  const {room}=await setup(),p=await enter(room);
  const m=room.monster("slime-1")!;
  await cast(room,p);
  room.advance(950);
  await cast(room,p);
  room.advance(200);
  await until(()=>p.actions.length>=2);
  assert.ok(Math.abs(p.actions[1]!.startedAt-p.actions[0]!.startedAt-MAGE_PERIOD_MS)<.01);
  for(let n=0;n<15&&m.alive;n++){
    room.advance(1100);
    if(m.alive)await cast(room,p);
  }
  await until(()=>p.rewards.length===1);
  assert.equal(m.alive,false);
  await cast(room,p);
  room.advance(1200);
  await room.settleSaves();
  assert.equal(p.rewards.length,1);
  assert.equal(p.rewards[0]!.expGained,12);
  assert.equal(room.state.players.get(p.sessionId)!.exp,12);
});

test("G5.31 opt-in Archer uses a third identity and cannot use Warrior skills", async () => {
  const {room}=await setup(), key=newRequestId("same-key");
  setPlaytest(false);
  const warrior=await enter(room,false,key,true);
  assert.equal(room.state.players.get(warrior.sessionId)?.archerTrial,false);
  setPlaytest(true);
  const mage=await enter(room,true,key);
  const archer=await enter(room,false,key,true);
  assert.equal(room.state.players.size,3);
  const me=room.state.players.get(archer.sessionId)!;
  assert.equal(me.archerTrial,true);
  assert.equal(me.mageTrial,false);
  assert.equal(room.state.players.get(mage.sessionId)?.archerTrial,false);
  await sendAndWait(room,archer,C2S.learnSkills,{requestId:newRequestId(),ranks:{"warrior.thrust":1}});
  await sendAndWait(room,archer,C2S.attack,{requestId:newRequestId(),kind:"skill",targetId:"slime-1",aimX:1410,aimY:800});
  await cast(room,archer,"missing");
  await until(()=>archer.rejected.length===3);
  assert.equal(archer.actions.length,0);
});

test("G5.31 walking Archer releases once at 444 ms and all three clients agree on the hit",async()=>{
  const {room}=await setup(), archer=await enter(room,false,undefined,true);
  const mage=await enter(room),warrior=await enter(room,false);
  await sendAndWait(room,archer,C2S.input,{seq:1,moveX:0,moveY:1});
  const id=newRequestId();
  await cast(room,archer,"slime-1",id);
  await cast(room,archer,"slime-1",id);
  room.advance(400);
  assert.equal(archer.bolts.length,0);
  room.advance(100);
  await until(()=>archer.bolts.length===1);
  const event=archer.bolts[0]!,action=archer.actions[0]!;
  assert.equal(action.moveId,ARCHER_BASIC.moveId);
  assert.equal(event.projectile,"arrow");
  assert.equal(event.launchedAt-action.startedAt,444);
  assert.ok(event.y>765);
  assert.equal(room.monster("slime-1")!.state.shield,42);
  await sendAndWait(room,archer,C2S.mageCancel,{});
  room.advance(500);
  await until(()=>[warrior,mage,archer].every(p=>p.hits.length===1));
  for(const viewer of [warrior,mage]){
    assert.deepEqual(viewer.bolts,archer.bolts);
    assert.deepEqual(viewer.hits,archer.hits);
  }
  assert.equal(archer.hits[0]!.targetId,"slime-1");
  assert.ok(archer.hits[0]!.absorbed!>0);
});

for(const mode of ["left-hand","right-hand","range","dash","cancel","respawn"] as const){
  test("G5.31 prevents invalid arrow damage on "+mode,async()=>{
    const {room}=await setup(), p=await enter(room,false,undefined,true);
    const me=room.state.players.get(p.sessionId)!, m=room.monster("slime-1")!;
    await cast(room,p);
    room.advance(mode==="respawn"?500:300);
    if(mode==="respawn")m.spawnSeq++;
    if(mode==="range")me.x-=200;
    if(mode==="left-hand"||mode==="right-hand")me.gear.set(mode,"test-weapon");
    if(mode==="cancel")await sendAndWait(room,p,C2S.mageCancel,{});
    if(mode==="dash")await sendAndWait(room,p,C2S.dash,{seq:1,dirX:1,dirY:0});
    room.advance(950);
    assert.equal(m.state.shield,42);
    assert.equal(p.hits.length,0);
  });
}

test("G5.31 buffered shots keep 800 ms period and killing a monster earns EXP once",async()=>{
  const {room}=await setup(),p=await enter(room,false,undefined,true);
  const m=room.monster("slime-1")!;
  await cast(room,p);
  room.advance(720);
  await cast(room,p);
  room.advance(200);
  await until(()=>p.actions.length>=2);
  assert.equal(p.actions[1]!.startedAt-p.actions[0]!.startedAt,800);
  for(let n=0;n<15&&m.alive;n++){
    room.advance(850);
    if(m.alive)await cast(room,p);
  }
  await until(()=>p.rewards.length===1);
  await cast(room,p);
  room.advance(1200);
  await room.settleSaves();
  assert.equal(p.rewards.length,1);
  assert.equal(room.state.players.get(p.sessionId)!.exp,12);
});
