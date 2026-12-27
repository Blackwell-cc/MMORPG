import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, FIRST_MAP, type LearnSkillsResult, type MageBoltEvent } from "@upclass/shared";
import { ARCHER_BASIC, ARCHER_VOLLEY, VOLLEY, volleyDamage } from "@upclass/shared/data/archer.ts";
import { MAGE_BASIC, MAGE_PERIOD_MS } from "@upclass/shared/data/mage.ts";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { setPlaytest } from "../../src/playtest.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, watch, newRequestId, sendAndWait, until, learnStarters, type TestPlayer } from "./helpers.ts";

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

test("G2.17 ยิงลม: ยิงปกติที่ไม่ส่งเป้า Mage และ Archer ปล่อยลูกไปทางเมาส์ ไม่มีมอนในแนว = ไม่โดนใคร จังหวะเท่ายิงปกติ · พุ่งอยู่ยิงไม่ได้", async () => {
  const { room } = await setup();
  for (const archer of [false, true]) {
    const p = await enter(room, !archer, undefined, archer);
    const me = room.state.players.get(p.sessionId)!;
    const air = () => sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: me.x, aimY: me.y + 300 });
    await air();
    await until(() => p.actions.length > 0);
    const e = p.actions[0]!;
    assert.equal(e.moveId, archer ? ARCHER_BASIC.moveId : MAGE_BASIC.moveId);
    assert.equal(e.targetId, undefined);
    assert.ok(Math.abs(e.angle! - Math.PI / 2) < 0.01);
    assert.ok(Math.abs(me.facing - Math.PI / 2) < 0.01);
    await air();
    await until(() => p.rejected.length > 0);
    assert.equal(p.rejected[0]!.reason, "busy", "ยิงถี่กว่าปกติไม่ได้");
    room.advance(700);
    await until(() => p.bolts.length > 0);
    const b = p.bolts[0]!;
    assert.equal(b.targetId, "");
    assert.equal(b.projectile, archer ? "arrow" : undefined);
    assert.ok(Math.abs(b.air!.x - me.x) < 1 && b.air!.y > me.y + 300, JSON.stringify(b.air));
    room.advance(1500);
    assert.equal(p.hits.length, 0);
    // มีเป้าที่ไม่มีจริง = ปฏิเสธเหมือนเดิม
    await sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 0, aimY: 0, targetId: "nobody" });
    await until(() => p.rejected.some((r) => r.reason === "mage-no-target"));
  }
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
  // (G2.17) ยิงปกติที่ไม่ส่งเป้า = ยิงลม มีเทสต์ของตัวเองด้านล่าง · ส่งเป้าที่ไม่มีจริงยังถูกปฏิเสธ
  await cast(room,p,"not-a-monster");
  await sendAndWait(room,p,C2S.attack,{requestId:newRequestId(),kind:"skill",aimX:1410,aimY:800});
  await until(()=>p.rejected.length===2);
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
  room.advance(300);
  await until(()=>p.actions.length===1);
  assert.ok(Math.abs(p.actions[0]!.resolvesAt-p.actions[0]!.startedAt-1000/3)<.01);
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
  room.advance(750);
  await cast(room,p);
  room.advance(200);
  await until(()=>p.actions.length>=2);
  assert.ok(Math.abs(p.actions[1]!.startedAt-p.actions[0]!.startedAt-MAGE_PERIOD_MS)<.01);
  assert.ok(Math.abs(p.actions[1]!.startedAt-p.actions[0]!.startedAt-2500/3)<.01);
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
  const results: LearnSkillsResult[] = [];
  archer.sdk.onMessage(S2C.learnSkillsResult, (r: LearnSkillsResult) => results.push(r));
  await sendAndWait(room,archer,C2S.learnSkills,{requestId:newRequestId(),ranks:{"warrior.thrust":1}});
  await until(()=>results.length===1);
  assert.equal(results[0]!.reason,"unknown-skill");
  await sendAndWait(room,archer,C2S.attack,{requestId:newRequestId(),kind:"skill",targetId:"slime-1",aimX:1410,aimY:800});
  await cast(room,archer,"missing");
  await until(()=>archer.rejected.length===2);
  assert.equal(archer.actions.length,0);
});

test("G5.31 walking Archer releases once at 355 ms and all three clients agree on the hit",async()=>{
  const {room}=await setup(), archer=await enter(room,false,undefined,true);
  const mage=await enter(room),warrior=await enter(room,false);
  // (G3.14) ลูกธนูโดนตัวแรกที่ขวางทาง: ย้ายอีกตัวออกจากแนวยิง
  room.monster("slime-2")!.state.y=1100;
  await sendAndWait(room,archer,C2S.input,{seq:1,moveX:0,moveY:1});
  const id=newRequestId();
  await cast(room,archer,"slime-1",id);
  await cast(room,archer,"slime-1",id);
  room.advance(340);
  assert.equal(archer.bolts.length,0);
  room.advance(100);
  await until(()=>archer.bolts.length===1);
  const event=archer.bolts[0]!,action=archer.actions[0]!;
  assert.equal(action.moveId,ARCHER_BASIC.moveId);
  assert.equal(event.projectile,"arrow");
  assert.equal(event.launchedAt-action.startedAt,355);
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

test("G5.31 buffered shots keep 640 ms period and killing a monster earns EXP once",async()=>{
  const {room}=await setup(),p=await enter(room,false,undefined,true);
  const m=room.monster("slime-1")!;
  await cast(room,p);
  room.advance(560);
  await cast(room,p);
  room.advance(200);
  await until(()=>p.actions.length>=2);
  assert.equal(p.actions[1]!.startedAt-p.actions[0]!.startedAt,640);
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

const shoot = (room:FieldRoom, p:TestPlayer, id=newRequestId()) =>
  sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:VOLLEY.id,requestId:id,targetId:"slime-1",aimX:0,aimY:0});

test("G5.34 one payment, three locked arrows, two separate nearby targets and identical observers", async () => {
  setPlaytest(true);
  const {room}=await makeRoom(server,{spawn:{x:1000,y:800},slimes:[
    {x:1310,y:800},{x:1400,y:830},{x:1370,y:740},{x:1440,y:810}],
    sight:emptyCollisionWorld(FIRST_MAP.width,FIRST_MAP.height),monsterBreak:true});
  const p=await enter(room,false,undefined,true), viewer=await enter(room,false);
  await learnStarters(room,p,"archer"); // (G5.92) ห่าธนูเริ่ม 0
  const before=p.growths.at(-1)!;
  assert.equal(before.skillRanks[VOLLEY.id],1);
  const id=newRequestId();
  await sendAndWait(room,p,C2S.input,{seq:1,moveX:0,moveY:1});
  await shoot(room,p,id);
  await shoot(room,p,id);
  room.advance(200);
  assert.equal(p.bolts.length,0);
  for(let i=0;i<16;i++)room.advance(40);
  await until(()=>p.hits.length>=5 && viewer.hits.length>=5);
  assert.deepEqual(p.hits,viewer.hits);
  assert.deepEqual(p.bolts,viewer.bolts);
  assert.equal(p.actions.filter(e=>e.moveId===VOLLEY.id).length,1);
  // 2 MP/s regen restores one point after 500ms. Inspect the debit before regeneration.
  assert.equal(Math.min(...p.growths.map(g=>g.mp)),before.mp-VOLLEY.mpCost);
  assert.deepEqual(p.bolts.filter(b=>b.targetId==="slime-1").map(b=>b.launchedAt-p.actions[0]!.startedAt), ARCHER_VOLLEY.beats.map(b=>b.atMs));
  assert.equal(p.hits.filter(e=>e.targetId==="slime-1").length,3);
  assert.equal(new Set(p.hits.map(e=>e.targetId)).size,3);
  assert.equal(new Set(p.hits.map(e=>e.hitIndex)).size,5);
  assert.equal(p.hits.length,5);
  assert.ok(room.state.players.get(p.sessionId)!.y>800);
});

test("G5.34 Warrior and Mage cannot request Archer volleys and dash cancels arrows still on the string",async()=>{
  const {room}=await setup(), p=await enter(room,false,undefined,true);
  await learnStarters(room,p,"archer"); // (G5.92) ห่าธนูเริ่ม 0
  for(const other of [await enter(room,false),await enter(room)]){
    await shoot(room,other);
    await until(()=>other.rejected.length===1);
    assert.equal(other.rejected[0]!.reason,"unknown-skill");
  }
  await shoot(room,p);
  room.advance(260);
  await sendAndWait(room,p,C2S.dash,{seq:1,dirX:0,dirY:1});
  for(let i=0;i<14;i++) room.advance(40);
  await until(()=>p.hits.some(h=>h.targetId==="slime-1"));
  assert.equal(p.bolts.filter(b=>b.targetId==="slime-1").length,1);
  assert.equal(p.hits.filter(h=>h.targetId==="slime-1").length,1);
});

test("G5.34 G5.109 held volley starts a fresh salvo every 2 s, buffered at the end of the cooldown",async()=>{
  const {room}=await setup(), p=await enter(room,false,undefined,true);
  await learnStarters(room,p,"archer"); // (G5.92) ห่าธนูเริ่ม 0
  await shoot(room,p);
  room.advance(1900); // 100 ms before the cooldown ends, within the input buffer.
  await shoot(room,p);
  room.advance(1000);
  await until(()=>p.hits.length>=8);
  const actions=p.actions.filter(e=>e.moveId===VOLLEY.id);
  assert.equal(actions.length,2);
  assert.equal(actions[1]!.startedAt-actions[0]!.startedAt,2000);
  for (const action of actions) {
    assert.equal(p.hits.filter(h=>h.actionId===action.actionId && h.targetId==="slime-1").length,3);
  }
});

test("G5.34 rejects ranks over cap without spending points, and a distant monster is not an echo target",async()=>{
  const {room}=await setup(), p=await enter(room,false,undefined,true);
  await learnStarters(room,p,"archer"); // (G5.92) ห่าธนูเริ่ม 0
  const answers:LearnSkillsResult[]=[];
  p.sdk.onMessage(S2C.learnSkillsResult,(r:LearnSkillsResult)=>answers.push(r));
  await until(()=>p.growths.length>0);
  await sendAndWait(room,p,C2S.learnSkills,{requestId:newRequestId(), ranks:{[VOLLEY.id]:11}});
  await until(()=>answers.length>0);
  const result=answers[0]!;
  assert.equal(result.reason,"over-cap");
  assert.equal(result.growth.skillPoints,p.growths[0]!.skillPoints);
  assert.equal(result.growth.skillRanks[VOLLEY.id],1);
  room.monster("slime-2")!.state.x=800;
  await shoot(room,p);
  for(let i=0;i<25;i++)room.advance(40);
  await until(()=>p.hits.length>=3);
  assert.equal(p.bolts.length,3);
  assert.ok(p.hits.every(hit=>hit.targetId==="slime-1"));
});

test("G5.34 G4.38 volley total grows at every rank, from 96% to 150% before criticals",()=>{
  let last=0;
  for(let rank=1;rank<=10;rank++){
    const total=ARCHER_VOLLEY.beats.reduce((sum,_,i)=>sum+volleyDamage(rank,i),0);
    assert.ok(Math.abs(total-17*(30+2*rank)*3/100)<1e-9);
    // เดิมปัดเศษทีละลูก: 16,16,17,17,18,18,19,19,20,20 ครึ่งหนึ่งของระดับไม่ได้อะไรเพิ่ม
    assert.ok(Math.round(total)>last); last=Math.round(total);
  }
});
