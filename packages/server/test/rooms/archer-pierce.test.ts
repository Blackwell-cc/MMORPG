import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, FIRST_MAP, type LearnSkillsResult, type MageBoltEvent } from "@upclass/shared";
import { PIERCE, PIERCE_PATH, VOLLEY, WING, WING_TIME, STRIDE, STRIDE_DISTANCE, stridePercent, pierceDamage, piercePercent, volleyDamage } from "@upclass/shared/data/archer.ts";
import { emptyCollisionWorld, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { GrowthSeat } from "../../src/growth/room-growth.ts";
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
  assert.deepEqual(ok.growth.skillRanks,{...ranks,[STRIDE.id]:0,[WING.id]:0});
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

const windRanks = { [VOLLEY.id]:3, [PIERCE.id]:1, [STRIDE.id]:1 };
const walk = (room:FieldRoom,p:TestPlayer,seq:number,moveX:number,moveY=0) =>
  sendAndWait(room,p,C2S.input,{seq,moveX,moveY});
const fireVolley = (room:FieldRoom,p:TestPlayer) =>
  sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:VOLLEY.id,requestId:newRequestId(),targetId:"slime-1",aimX:0,aimY:0});
const meter = (room:FieldRoom,p:TestPlayer) => room["runtimes"].get(p.sessionId)!.growth.snapshot(1).archerStride;

test("Stride requires volley 3, shares the normal budget and cannot be cast",async()=>{
  const {room,p}=await field([at(1300)]);
  const start=p.growths[0]!.skillPoints;
  await walk(room,p,1,1);
  room.advance(550);
  await walk(room,p,2,0);
  assert.equal(meter(room,p),undefined);
  assert.equal((await p.learn({...windRanks,[VOLLEY.id]:2})).reason,"needs-prerequisite");
  const id=newRequestId();
  const ok=await p.learn(windRanks,id);
  assert.equal(ok.spent,4);
  assert.equal(ok.growth.skillPoints,start-4);
  assert.equal(ok.growth.archerStride,0);
  assert.equal((await p.learn(windRanks,id)).repeated,true);
  await sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:STRIDE.id,requestId:newRequestId(),targetId:"slime-1",aimX:0,aimY:0});
  await until(()=>p.rejected.length===1);
  assert.equal(p.rejected[0]!.reason,"unknown-skill");
  assert.equal(p.actions.length,0);
  assert.deepEqual([0,1,2,3].map(stridePercent),[0,5,10,15]);
  assert.deepEqual([0,5,10,15].map(b=>pierceDamage(1,b)),[31,32,34,35]);
  assert.deepEqual([0,5,10,15].map(b=>[0,1,2].reduce((d,i)=>d+volleyDamage(3,i,b),0)),[17,18,19,19]);
});

test("Stride measures displacement after collision, ignores dash and idle, caps and clears on death",async()=>{
  const collision={width:FIRST_MAP.width,height:FIRST_MAP.height,circles:[],rects:[{x0:1060,x1:1090,y0:700,y1:900}]};
  const {room}=await makeRoom(server,{spawn:at(1000),slimes:[],collision});
  const p=await join(room), viewer=await join(room);
  await p.learn(windRanks);
  await walk(room,p,1,1);
  room.advance(600);
  const partial=meter(room,p)!;
  assert.ok(partial>0 && partial<=45);
  room.advance(500);
  assert.equal(meter(room,p),partial);
  await walk(room,p,2,0);
  await sendAndWait(room,p,C2S.dash,{seq:1,dirX:-1,dirY:0});
  room.advance(600);
  assert.ok(room.state.players.get(p.sessionId)!.x<950);
  assert.equal(meter(room,p),partial);
  await walk(room,p,3,-1,1);
  room.advance(950);
  assert.equal(meter(room,p),STRIDE_DISTANCE);
  await until(()=>p.growths.at(-1)?.archerStride===STRIDE_DISTANCE);
  assert.ok(viewer.growths.every(g=>g.archerStride===undefined));
  const rt=room["runtimes"].get(p.sessionId)!;
  const fresh=new GrowthSeat(await services.save.loadGrowth(rt.playerId),rt.state.level);
  fresh.archerTrial=true;
  assert.deepEqual(fresh.snapshot(rt.state.level).skillRanks,{...windRanks,[WING.id]:0});
  assert.equal(fresh.snapshot(rt.state.level).archerStride,0);
  rt.state.hp=0;
  room["onPlayerKilled"](rt);
  room.advance(50);
  await until(()=>p.growths.at(-1)?.archerStride===0);
});

test("One Stride covers all four contacts once. Basic, rejected and interrupted shots keep it",async()=>{
  const {room,p}=await field([at(1420),at(1560),at(1680),at(1800)]);
  await p.learn(windRanks);
  await walk(room,p,1,1);
  room.advance(550);
  await walk(room,p,2,0);
  await sendAndWait(room,p,C2S.attack,{kind:"basic",requestId:newRequestId(),targetId:"slime-1",aimX:0,aimY:0});
  room.advance(750);
  await until(()=>p.hits.length===1);
  assert.equal(p.hits[0]!.damage,17);
  assert.equal(meter(room,p),100);
  const g=room["runtimes"].get(p.sessionId)!.growth;
  g.mp=7;
  await shoot(room,p);
  await until(()=>p.rejected.some(r=>r.reason==="no-mp"));
  assert.equal(meter(room,p),100);
  g.mp=g.maxMp;
  await fireVolley(room,p);
  room.advance(100);
  await sendAndWait(room,p,C2S.dash,{seq:1,dirX:1,dirY:0});
  room.advance(650);
  assert.equal(meter(room,p),100);
  assert.equal(p.bolts.length,1);
  await shoot(room,p);
  room.advance(300);
  assert.equal(meter(room,p),100);
  room.advance(50);
  assert.equal(meter(room,p),0);
  room.advance(900);
  const damageToMobs=()=>p.hits.filter(h=>h.targetKind==="monster").map(h=>h.damage);
  await until(()=>damageToMobs().length>=5);
  assert.deepEqual(damageToMobs(),[17,32,32,32,32]);
  await shoot(room,p);
  room.advance(900);
  await until(()=>damageToMobs().length>=9);
  assert.deepEqual(damageToMobs().slice(5),[31,31,31,31]);
});

test("Stride snapshots the whole volley, including echoes, and leaves a new charge for the next salvo",async()=>{
  const {room,p}=await field([at(1410),at(1490),{x:1470,y:875}]);
  await p.learn({...windRanks,[STRIDE.id]:3});
  await walk(room,p,1,1);
  room.advance(500);
  await walk(room,p,2,0);
  await fireVolley(room,p);
  room.advance(200);
  assert.equal(meter(room,p),100);
  room.advance(50);
  assert.equal(meter(room,p),0);
  // Simulate a new charge between releases to make double-spend observable.
  room["runtimes"].get(p.sessionId)!.growth.walkStride(100);
  room.advance(650);
  await until(()=>p.hits.length>=5);
  assert.equal(meter(room,p),100);
  assert.deepEqual(p.hits.slice().sort((a,b)=>a.hitIndex-b.hitIndex).map(h=>h.damage),[6,7,6,13,13]);
});

test("Reaching full after first release does not boost a volley halfway through",async()=>{
  const {room,p}=await field([at(1350)]);
  await p.learn({...windRanks,[STRIDE.id]:3});
  await fireVolley(room,p);
  room.advance(250);
  room["runtimes"].get(p.sessionId)!.growth.walkStride(100);
  room.advance(650);
  await until(()=>p.hits.length>=3);
  assert.deepEqual(p.hits.map(h=>h.damage),[6,5,6]);
  assert.equal(meter(room,p),100);
});

const wingRanks = {...windRanks,[WING.id]:3};
const castWing=(room:FieldRoom,p:TestPlayer,requestId=newRequestId())=>
  sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:WING.id,requestId,aimX:0,aimY:0});

test("Wing is self-only, requires both prerequisite branches and never stacks or double-charges",async()=>{
  const {room,p}=await field([]);
  const other=await join(room,false);
  const g=room["runtimes"].get(p.sessionId)!.growth, me=room.state.players.get(p.sessionId)!;
  await castWing(room,p);
  await until(()=>p.rejected.length===1);
  assert.equal(p.rejected[0]!.reason,"not-learned");
  await castWing(room,other);
  await until(()=>other.rejected.length===1);
  assert.equal(other.rejected[0]!.reason,"unknown-skill");
  for (const id of [STRIDE.id,PIERCE.id]) {
    const partial:Record<string,number>={...wingRanks};
    delete partial[id];
    assert.equal((await p.learn(partial)).reason,"needs-prerequisite");
  }
  assert.equal((await p.learn({...wingRanks,[WING.id]:4})).reason,"over-cap");
  assert.equal((await p.learn(wingRanks)).spent,7);
  g.mp=2;
  await castWing(room,p);
  await until(()=>p.rejected.length===2);
  assert.equal(p.rejected[1]!.reason,"no-mp");
  assert.equal(me.wingUntil,0);
  g.mp=20;
  const id=newRequestId();
  await castWing(room,p,id);
  await castWing(room,p,id);
  const start=me.wingUntil-WING_TIME.durationMs;
  assert.equal(me.wingReadyAt-start,10000);
  assert.equal(g.mp,17);
  assert.equal(me.wingRank,3);
  assert.equal(room.state.players.get(other.sessionId)!.wingUntil,0);
  assert.equal(p.bolts.length,0);
  assert.equal(p.actions.length,0);
  await walk(room,p,1,1);
  room.advance(1000);
  assert.ok(Math.abs(me.x-1253)<.01,"220 x 1.15 while active");
  await walk(room,p,2,0);
  room.advance(5000);
  await walk(room,p,3,1);
  room.advance(1000);
  assert.ok(Math.abs(me.x-1473)<.01,"normal speed after six seconds");
  await castWing(room,p);
  await until(()=>p.rejected.length===3);
  assert.equal(p.rejected[2]!.reason,"cooldown");
  assert.equal(me.wingReadyAt,start+10000);
  room.advance(3000);
  await castWing(room,p);
  assert.equal(me.wingUntil,start+16000);
  const fresh=new GrowthSeat(await services.save.loadGrowth(room["runtimes"].get(p.sessionId)!.playerId),me.level);
  fresh.archerTrial=true;
  assert.deepEqual(fresh.snapshot(me.level).skillRanks,wingRanks);
});

test("Wing takes a rank snapshot and extends acquisition + pierce flight, then expires",async()=>{
  const {room,p}=await field([at(1525),at(1526),at(1575),at(1797),at(1815)]);
  await p.learn({...wingRanks,[WING.id]:1});
  await shoot(room,p);
  await until(()=>p.rejected.length===1);
  assert.equal(p.rejected[0]!.reason,"mage-no-target");
  await castWing(room,p);
  await p.learn({[WING.id]:3});
  await shoot(room,p,"slime-2");
  await until(()=>p.rejected.length===2);
  assert.equal(p.rejected[1]!.reason,"mage-no-target");
  await shoot(room,p);
  room.advance(950);
  await until(()=>p.hits.length>=4);
  assert.equal(p.bolts[0]!.pierce!.length,798);
  assert.deepEqual(p.hits.map(h=>h.targetId),["slime-1","slime-2","slime-3","slime-4"]);
  room.advance(5250);
  const far=room.monster("slime-5")!;
  far.state.x=1520;
  await shoot(room,p,"slime-5");
  await until(()=>p.rejected.length===3);
  assert.equal(p.rejected[2]!.reason,"mage-no-target");
});

test("Casting Wing mid-draw keeps the volley intact, does not spend Stride, clears on death",async()=>{
  const {room,p}=await field([at(1380)]);
  await p.learn(wingRanks);
  const rt=room["runtimes"].get(p.sessionId)!;
  rt.growth.walkStride(100);
  const mp=rt.growth.mp;
  await fireVolley(room,p);
  room.advance(150);
  await castWing(room,p);
  assert.equal(meter(room,p),100);
  assert.equal(rt.growth.mp,mp-WING.mpCost-VOLLEY.mpCost);
  room.advance(650);
  await until(()=>p.hits.length>=3);
  assert.equal(p.bolts.length,3);
  assert.equal(p.actions.length,1);
  assert.equal(meter(room,p),0);
  const cooldown=rt.state.wingReadyAt;
  rt.state.hp=0;
  room["onPlayerKilled"](rt);
  assert.equal(rt.state.wingUntil,0);
  assert.equal(rt.state.wingReadyAt,cooldown);
});
