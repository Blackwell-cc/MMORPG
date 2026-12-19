import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, FIRST_MAP, type LearnSkillsResult, type MageBoltEvent } from "@upclass/shared";
import { PIERCE, PIERCE_PATH, VOLLEY, pierceDamage, piercePercent } from "@upclass/shared/data/archer.ts";
import { emptyCollisionWorld, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { setPlaytest, withPlaytestStart } from "../../src/playtest.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, watch, newRequestId, sendAndWait, until, type TestPlayer } from "./helpers.ts";

const services=withPlaytestStart(createDurableServices(":memory:",{sqlite:{checkpointWorker:false}}));
let server: ColyseusTestServer;
before(async()=>{
  setPlaytest(true);
  server=await bootFreePort(createServer(services));
});
afterEach(async()=>{ resetFieldRoomConfig(); await server.cleanup(); });
after(async()=>{ setPlaytest(false); await server.shutdown(); await services.save.close(); });

async function join(room:FieldRoom, archerTrial=true) {
  const sdk=await server.sdk.joinById(room.roomId,{playerKey:newRequestId("pierce"),name:"Test",archerTrial});
  const p=watch(sdk);
  const bolts:MageBoltEvent[]=[], answers:LearnSkillsResult[]=[];
  sdk.onMessage(S2C.mageBolt,(b:MageBoltEvent)=>bolts.push(b));
  sdk.onMessage(S2C.learnSkillsResult,(r:LearnSkillsResult)=>answers.push(r));
  await until(()=>p.growths.length>0);
  const learn=async(ranks:Record<string,number>,requestId=newRequestId())=>{
    const i=answers.length;
    await sendAndWait(room,p,C2S.learnSkills,{requestId,ranks});
    await until(()=>answers.length>i);
    return answers[i]!;
  };
  return Object.assign(p,{bolts,learn});
}

async function field(slimes:{x:number;y:number}[],sight:CollisionWorld=emptyCollisionWorld(FIRST_MAP.width,FIRST_MAP.height)){
  const {room}=await makeRoom(server,{spawn:{x:1000,y:800},slimes,sight});
  return {room,p:await join(room)};
}
const shoot=(room:FieldRoom,p:TestPlayer,targetId="slime-1",requestId=newRequestId())=>
  sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:PIERCE.id,requestId,targetId,aimX:0,aimY:0});
const ranks={ [VOLLEY.id]:2, [PIERCE.id]:1 };
const at=(x:number)=>({x,y:800});

test("Pierce requires volley 2. Atomic learning and replay keep the same points and ranks", async()=>{
  const {room,p}=await field([at(1320)]);
  const start=p.growths[0]!;
  await shoot(room,p);
  await until(()=>p.rejected.length===1);
  assert.equal(p.rejected[0]!.reason,"not-learned");
  assert.equal((await p.learn({[PIERCE.id]:1})).reason,"needs-prerequisite");
  const id=newRequestId();
  const ok=await p.learn(ranks,id);
  assert.equal(ok.spent,2);
  assert.equal(ok.growth.skillPoints,start.skillPoints-2);
  assert.deepEqual(ok.growth.skillRanks,ranks);
  const again=await p.learn(ranks,id);
  assert.equal(again.repeated,true);
  assert.equal(again.growth.skillPoints,ok.growth.skillPoints);
  const warrior=await join(room,false);
  assert.equal((await warrior.learn(ranks)).reason,"unknown-skill");
  await shoot(room,warrior);
  await until(()=>warrior.rejected.length===1);
  assert.equal(warrior.rejected[0]!.reason,"unknown-skill");
});

test("Pierce releases once, reaches four in spatial order through the lock, skips off-axis, rear, and fifth targets",async()=>{
  const {room,p}=await field([at(1360),at(1190),at(1640),at(1500),at(1720),{x:1270,y:910},at(915)]);
  const viewer=await join(room,false);
  assert.ok((await p.learn(ranks)).ok);
  const initial=p.growths.at(-1)!.mp, id=newRequestId();
  await shoot(room,p,"slime-1",id);
  await shoot(room,p,"slime-1",id);
  room.advance(300);
  assert.equal(p.bolts.length,0);
  room.advance(50);
  await until(()=>p.bolts.length===1);
  assert.equal(p.bolts[0]!.launchedAt-p.actions[0]!.startedAt,305);
  assert.equal(p.bolts[0]!.pierce?.length,760);
  room.advance(500);
  await until(()=>viewer.hits.length>=4 && p.hits.length>=4);
  assert.equal(p.bolts.length,1);
  assert.deepEqual(viewer.bolts,p.bolts);
  assert.deepEqual(viewer.hits,p.hits);
  assert.deepEqual(p.hits.map(h=>h.targetId),["slime-2","slime-1","slime-4","slime-3"]);
  assert.deepEqual(p.hits.map(h=>h.hitIndex),[0,1,2,3]);
  assert.equal(Math.min(...p.growths.map(g=>g.mp)),initial-PIERCE.mpCost);
  await shoot(room,p);
  await until(()=>p.rejected.length>0);
  assert.equal(p.rejected.at(-1)!.reason,"cooldown");
  room.advance(250);
  await shoot(room,p);
  room.advance(150);
  await until(()=>p.actions.length>=2);
  assert.equal(p.actions[1]!.startedAt-p.actions[0]!.startedAt,1200);
});

test("Pierce keeps its release line when its first target dies and another steps off it",async()=>{
  const {room,p}=await field([at(1220),at(1450),at(1660),at(1840)]);
  await p.learn(ranks);
  room.monster("slime-1")!.state.hp=1;
  await shoot(room,p);
  room.advance(350);
  room.monster("slime-2")!.state.y=1030;
  await sendAndWait(room,p,C2S.input,{seq:1,moveX:0,moveY:1});
  room.advance(550);
  await until(()=>p.hits.length>=2 && p.rewards.length>0);
  assert.ok(p.hits[0]!.killed);
  assert.deepEqual(p.hits.map(h=>h.targetId),["slime-1","slime-3"]);
  assert.equal(p.rewards.length,1);
});

test("Pierce hits only once in front of a wall, even if the target stays in the corridor",async()=>{
  const sight={width:FIRST_MAP.width,height:FIRST_MAP.height,circles:[],rects:[{x0:1350,x1:1380,y0:718,y1:910}]};
  const {room,p}=await field([at(1190),at(1480)],sight);
  await p.learn(ranks);
  await shoot(room,p);
  room.advance(900);
  await until(()=>p.hits.length>=1);
  assert.ok(p.bolts[0]!.pierce!.length<=350);
  assert.deepEqual(p.hits.map(h=>h.targetId),["slime-1"]);
});

test("Wide wind catches staggered targets at either edge, missing one unit past the rim",async()=>{
  const {room,p}=await field([at(1200),at(1330),at(1450),at(1570),at(1680)]);
  await p.learn(ranks);
  const edge=PIERCE_PATH.halfWidth+room.monster("slime-1")!.def.bodyRadius;
  for(const [i,delta] of [edge,-edge,edge+1,-edge-1].entries()) {
    room.monster("slime-"+(i+2))!.state.y+=delta;
  }
  await shoot(room,p);
  room.advance(850);
  await until(()=>p.hits.length>=3);
  assert.deepEqual(p.hits.map(h=>h.targetId),["slime-1","slime-2","slime-3"]);
  assert.ok(p.hits.every(h=>h.damage>20));
});

test("Pierce uses 8 MP once per cast and refuses 7 MP without a projectile",async()=>{
  const {room,p}=await field([at(1330)]);
  await p.learn(ranks);
  const seat=room["runtimes"].get(p.sessionId)!;
  seat.growth.mp=7;
  await shoot(room,p);
  await until(()=>p.rejected.length>0);
  assert.equal(p.rejected.at(-1)!.reason,"no-mp");
  assert.equal(seat.growth.mp,7);
  assert.equal(p.bolts.length,0);
  assert.equal(p.actions.length,0);
  seat.growth.mp=8;
  await shoot(room,p);
  await until(()=>p.actions.length===1);
  assert.equal(seat.growth.mp,0);
  assert.equal(piercePercent(1),180);
  assert.equal(piercePercent(10),270);
  assert.equal(pierceDamage(1),31);
  assert.equal(pierceDamage(10),46);
});
