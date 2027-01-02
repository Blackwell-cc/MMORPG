import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, FIRST_MAP, type LearnSkillsResult, type MageBoltEvent } from "@upclass/shared";
import { ARCHER_PIERCE, PULSE, MARK, SIGHT, archerRange, wingFactor, ROOTS, ROOT_GUARD, DEW, dewInterval, THORNS, ARCHER_THORNS, THORN_BLOOM, thornPercent, SEED, SEED_POD, burstDurationMs, BURST, FIRE_BURST, EMBER, RAIN, ARCHER_RAIN, FIRE_RAIN, rainDamage, rainPercent, ARCHER_BASIC, ARCHER_BRAND, BRAND, FIRE_BRAND, brandDamage, PIERCE, PIERCE_PATH, VOLLEY, WING, WING_TIME, TEMPEST, STORM, ARCHER_TEMPEST, tempestDamage, tempestPercent, pierceDamage, piercePercent, volleyDamage } from "@upclass/shared/data/archer.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";
import { emptyCollisionWorld, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { referenceCombatStats } from "@upclass/shared/rules/derived-stats.ts";
import { GrowthSeat } from "../../src/growth/room-growth.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { setPlaytest, withPlaytestStart } from "../../src/playtest.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { giveSkills, ninePoints, learnStarters, makeRoom, watch, newRequestId, sendAndWait, until, type TestPlayer } from "./helpers.ts";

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
  // (G5.92) every class starts at 0: buy the three starters first, so each test below begins with volley, brand and seed 1
  await until(()=>p.growths.length>0);
  ninePoints(room["runtimes"].get(p.sessionId)!.growth); // (G4.60) the gate tests below spend up to 18 points
  await learnStarters(room,p,archerTrial?"archer":"warrior");
  const learn=async(ranks:Record<string,number>,requestId=newRequestId())=>{
    const i=answers.length;
    await sendAndWait(room,p,C2S.learnSkills,{requestId,ranks});
    await until(()=>answers.length>i);
    return answers[i]!;
  };
  // (G5.111) fight tests set the ranks they need directly; only the gate tests below use the real learn request
  const give=(ranks:Record<string,number>)=>giveSkills(room,p,ranks);
  return Object.assign(p,{bolts,learn,give});
}

async function field(slimes:{x:number;y:number}[],sight:CollisionWorld=emptyCollisionWorld(FIRST_MAP.width,FIRST_MAP.height)){
  const {room}=await makeRoom(server,{spawn:{x:1000,y:800},slimes,sight});
  return {room,p:await join(room)};
}
const shoot=(room:FieldRoom,p:TestPlayer,targetId="slime-1",requestId=newRequestId())=>
  sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:PIERCE.id,requestId,targetId,aimX:0,aimY:0});
const ranks={ [VOLLEY.id]:5, [PIERCE.id]:1 };
const at=(x:number)=>({x,y:800});

test("Pierce requires volley 5 (G5.111). Atomic learning and replay keep the same points and ranks", async()=>{
  const {room,p}=await field([at(1320)]);
  const start=p.growths[0]!;
  await shoot(room,p);
  await until(()=>p.rejected.length===1);
  assert.equal(p.rejected[0]!.reason,"not-learned");
  for(const volley of [1,4]) assert.equal((await p.learn({...(volley>1&&{[VOLLEY.id]:volley}),[PIERCE.id]:1})).reason,"needs-prerequisite");
  const id=newRequestId();
  const ok=await p.learn(ranks,id);
  assert.equal(ok.spent,5);
  assert.equal(ok.growth.skillPoints,start.skillPoints-5);
  assert.deepEqual(ok.growth.skillRanks,{...ranks,[PULSE.id]:0,[MARK.id]:0,[SIGHT.id]:0,[ROOTS.id]:0,[DEW.id]:0,[THORNS.id]:0,[SEED.id]:1,[BURST.id]:0,[EMBER.id]:0,[RAIN.id]:0,[BRAND.id]:1,[TEMPEST.id]:0,[WING.id]:0});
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
  await p.give(ranks);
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
  room.advance(ARCHER_PIERCE.cooldownMs-950);
  await shoot(room,p);
  room.advance(150);
  const shots=()=>p.actions.filter(a=>a.moveId===PIERCE.id);
  await until(()=>shots().length>=2);
  assert.equal(shots()[1]!.startedAt-shots()[0]!.startedAt,3000);
});

test("Pierce keeps its release line when its first target dies and another steps off it",async()=>{
  const {room,p}=await field([at(1220),at(1450),at(1660),at(1840)]);
  await p.give(ranks);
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
  await p.give(ranks);
  await shoot(room,p);
  room.advance(900);
  await until(()=>p.hits.length>=1);
  assert.ok(p.bolts[0]!.pierce!.length<=350);
  assert.deepEqual(p.hits.map(h=>h.targetId),["slime-1"]);
});

test("Wide wind catches staggered targets at either edge, missing one unit past the rim",async()=>{
  const {room,p}=await field([at(1200),at(1330),at(1450),at(1570),at(1680)]);
  await p.give(ranks);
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

test("Pierce pays once per cast and refuses insufficient MP without a projectile",async()=>{
  const {room,p}=await field([at(1330)]);
  await p.give(ranks);
  const seat=room["runtimes"].get(p.sessionId)!;
  seat.growth.mp=PIERCE.mpCost-1;
  await shoot(room,p);
  await until(()=>p.rejected.length>0);
  assert.equal(p.rejected.at(-1)!.reason,"no-mp");
  assert.equal(seat.growth.mp,PIERCE.mpCost-1);
  assert.equal(p.bolts.length,0);
  assert.equal(p.actions.length,0);
  seat.growth.mp=PIERCE.mpCost;
  await shoot(room,p);
  await until(()=>p.actions.length===1);
  assert.equal(seat.growth.mp,0);
  assert.equal(piercePercent(1),144);
  assert.equal(piercePercent(10),270);
  assert.equal(Math.round(pierceDamage(1)),24);
  assert.equal(Math.round(pierceDamage(10)),46);
});

const windRanks = { [VOLLEY.id]:5, [PIERCE.id]:5 };
const walk = (room:FieldRoom,p:TestPlayer,seq:number,moveX:number,moveY=0) =>
  sendAndWait(room,p,C2S.input,{seq,moveX,moveY});
const fireVolley = (room:FieldRoom,p:TestPlayer) =>
  sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:VOLLEY.id,requestId:newRequestId(),targetId:"slime-1",aimX:0,aimY:0});
const wingRanks = {...windRanks,[WING.id]:5};
const castWing=(room:FieldRoom,p:TestPlayer,requestId=newRequestId())=>
  sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:WING.id,requestId,aimX:0,aimY:0});

test("Wing is self-only, requires Volley 5 and never stacks or double-charges",async()=>{
  const {room,p}=await field([]);
  const other=await join(room,false);
  const g=room["runtimes"].get(p.sessionId)!.growth, me=room.state.players.get(p.sessionId)!;
  await castWing(room,p);
  await until(()=>p.rejected.length===1);
  assert.equal(p.rejected[0]!.reason,"not-learned");
  await castWing(room,other);
  await until(()=>other.rejected.length===1);
  assert.equal(other.rejected[0]!.reason,"unknown-skill");
  assert.equal((await p.learn({[VOLLEY.id]:4,[WING.id]:1})).reason,"needs-prerequisite");
  assert.equal((await p.learn({...wingRanks,[WING.id]:6})).reason,"over-cap");
  assert.equal((await p.learn(wingRanks)).spent,14);
  const wingMp=skillMpCost(WING.id,5);
  g.mp=wingMp-1;
  await castWing(room,p);
  await until(()=>p.rejected.length===2);
  assert.equal(p.rejected[1]!.reason,"no-mp");
  assert.equal(me.wingUntil,0);
  g.mp=20;
  const id=newRequestId();
  await castWing(room,p,id);
  await castWing(room,p,id);
  const start=me.wingUntil-WING_TIME.durationMs;
  assert.equal(me.wingReadyAt-start,60_000);
  assert.equal(me.wingUntil,me.wingReadyAt);
  assert.equal(g.mp,20-wingMp);
  assert.equal(me.wingRank,5);
  assert.equal(room.state.players.get(other.sessionId)!.wingUntil,0);
  assert.equal(p.bolts.length,0);
  assert.equal(p.actions.length,0);
  await walk(room,p,1,1);
  room.advance(1000);
  assert.ok(Math.abs(me.x-1000-PLAYER.walkSpeed*1.15)<.01,"walking speed x 1.15 while active");
  await walk(room,p,2,0);
  room.advance(WING_TIME.durationMs-1050);
  await castWing(room,p);
  await until(()=>p.rejected.length===3);
  assert.equal(p.rejected[2]!.reason,"cooldown");
  assert.equal(me.wingReadyAt,start+60_000);
  room.advance(50);
  await walk(room,p,3,1);
  room.advance(1000);
  assert.ok(Math.abs(me.x-1000-PLAYER.walkSpeed*2.15)<.01,"normal speed after one minute");
  await castWing(room,p);
  assert.equal(me.wingUntil,start+121_000);
  const fresh=new GrowthSeat(await services.save.loadGrowth(room["runtimes"].get(p.sessionId)!.playerId),me.level);
  fresh.archerTrial=true;
  assert.deepEqual(fresh.snapshot(me.level).skillRanks,{...wingRanks,[PULSE.id]:0,[MARK.id]:0,[SIGHT.id]:0,[ROOTS.id]:0,[DEW.id]:0,[THORNS.id]:0,[SEED.id]:1,[BURST.id]:0,[EMBER.id]:0,[RAIN.id]:0,[BRAND.id]:1,[TEMPEST.id]:0});
});

test("Wing takes a rank snapshot and extends acquisition + pierce flight, then expires",async()=>{
  const {room,p}=await field([at(1530),at(1531),at(1575),at(1797),at(1815)]);
  await p.give({...wingRanks,[WING.id]:2}); // 6%: 500 → 530
  await shoot(room,p);
  await until(()=>p.rejected.length===1);
  assert.equal(p.rejected[0]!.reason,"mage-no-target");
  await castWing(room,p);
  await p.give({[WING.id]:5});
  await shoot(room,p,"slime-2");
  await until(()=>p.rejected.length===2);
  assert.equal(p.rejected[1]!.reason,"mage-no-target");
  await shoot(room,p);
  room.advance(950);
  await until(()=>p.hits.length>=4);
  assert.equal(p.bolts[0]!.pierce!.length,Math.round(760*1.06));
  assert.deepEqual(p.hits.map(h=>h.targetId),["slime-1","slime-2","slime-3","slime-4"]);
  // Exercise the expiry boundary without simulating a minute of monster pursuit.
  room.state.players.get(p.sessionId)!.wingUntil=room["now"]+150;
  room.advance(200);
  const far=room.monster("slime-5")!;
  far.state.x=1520;
  await shoot(room,p,"slime-5");
  await until(()=>p.rejected.length===3);
  assert.equal(p.rejected[2]!.reason,"mage-no-target");
});

test("Casting Wing mid-draw keeps the volley intact, clears on death",async()=>{
  const {room,p}=await field([at(1380)]);
  await p.give(wingRanks);
  const rt=room["runtimes"].get(p.sessionId)!;
  const mp=rt.growth.mp;
  await fireVolley(room,p);
  room.advance(150);
  await castWing(room,p);
  assert.equal(rt.growth.mp,mp-skillMpCost(WING.id,wingRanks[WING.id]!)-skillMpCost(VOLLEY.id,wingRanks[VOLLEY.id]!));
  room.advance(650);
  await until(()=>p.hits.length>=3);
  assert.equal(p.bolts.length,3);
  assert.equal(p.actions.length,1);
  rt.state.hp=0;
  room["onPlayerKilled"](rt);
  assert.equal(rt.state.wingUntil,0);
  assert.equal(rt.state.wingReadyAt,0);
});

const ultRanks = {...wingRanks,[TEMPEST.id]:3};
const stormShot = (room:FieldRoom,p:TestPlayer,requestId=newRequestId(),targetId="slime-1") =>
  sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:TEMPEST.id,requestId,targetId,aimX:900,aimY:300});

test("Retired Stride is excluded from the budget and Wing can be learned without Pierce",async()=>{
  const {room,p}=await field([at(1320)]);
  const g=room["runtimes"].get(p.sessionId)!.growth;
  const start=g.snapshot(1).skillPoints;
  assert.equal((await p.learn({"archer.stride":1})).reason,"unknown-skill");
  g.record.skillsLearned["archer.stride"]=3;
  assert.equal(g.snapshot(1).skillPoints,start);
  assert.equal((await p.learn({[VOLLEY.id]:5,[WING.id]:1})).spent,5);
  assert.equal(g.snapshot(1).skillPoints,start-5);
  assert.equal((await p.learn({[TEMPEST.id]:1})).reason,"needs-prerequisite");
});

test("Tempest requires both siblings, a lock and MP. Cannot pay twice or bypass cooldown",async()=>{
  const {room,p}=await field([at(1340)]);
  const rt=room["runtimes"].get(p.sessionId)!;
  assert.equal((await p.learn({...windRanks,[TEMPEST.id]:1})).reason,"needs-prerequisite");
  // (G5.111) 5 + 5 + 5 for the path, then the first rank: exactly what Job 10 can pay
  assert.equal((await p.learn({...ultRanks,[TEMPEST.id]:1})).spent,15);
  rt.growth.mp=TEMPEST.mpCost-1;
  await stormShot(room,p);
  await until(()=>p.rejected.length===1);
  assert.equal(rt.growth.mp,TEMPEST.mpCost-1);
  rt.growth.mp=2*TEMPEST.mpCost;
  await stormShot(room,p,newRequestId(),"missing");
  await until(()=>p.rejected.length===2);
  assert.equal(rt.growth.mp,2*TEMPEST.mpCost);
  const id=newRequestId();
  await stormShot(room,p,id);
  await stormShot(room,p,id);
  assert.equal(rt.growth.mp,TEMPEST.mpCost);
  room.advance(400);
  await until(()=>p.bolts.length===1);
  assert.equal(p.hits.length,0);
  assert.equal(p.bolts[0]!.tempest?.x,1340);
  assert.equal(rt.skillReadyAt.get(TEMPEST.id),p.actions[0]!.startedAt+ARCHER_TEMPEST.cooldownMs);
  room.advance(250);
  await stormShot(room,p);
  await until(()=>p.rejected.some(r=>r.reason==="cooldown"));
  assert.equal(p.bolts.length,1);
});

test("Tempest has three pulses and a finisher on six bodies while moving, including for observers",async()=>{
  const {room,p}=await field([1350,1370,1390,1410,1430,1450,1470,1600].map(at));
  const viewer=await join(room,false);
  for(let i=1;i<=8;i++) room.monster("slime-"+i)!.state.hp=1000;
  await p.give(ultRanks);
  await stormShot(room,p);
  await walk(room,p,1,-1);
  room.advance(1400);
  await until(()=>p.hits.length>=24 && viewer.hits.length>=24);
  assert.equal(p.hits.length,24);
  assert.deepEqual(viewer.hits,p.hits);
  assert.deepEqual(viewer.bolts,p.bolts);
  assert.equal(viewer.bolts.length,1);
  assert.ok(room.state.players.get(p.sessionId)!.x<1000);
  for(let index=0;index<=STORM.pulses;index++) {
    const hits=p.hits.filter(h=>h.hitIndex===index);
    assert.equal(hits.length,6);
    assert.deepEqual(hits.map(h=>h.targetId).sort(),[1,2,3,4,5,6].map(n=>"slime-"+n));
  }
  assert.deepEqual([1,2,3,4,5].map(rank=>tempestPercent(rank,0)*3+tempestPercent(rank,3)),[354,408,462,516,570]);
  assert.equal(Math.round(tempestDamage(5,3)),48);
});

test("Tempest remains on the ground when the lock dies, respects cover and dodging",async()=>{
  const sight={width:FIRST_MAP.width,height:FIRST_MAP.height,circles:[],rects:[{x0:1460,x1:1480,y0:718,y1:910}]};
  const {room,p}=await field([at(1340),at(1400),at(1420),at(1500)],sight);
  await p.give(ultRanks);
  room.monster("slime-1")!.state.hp=1;
  room.monster("slime-2")!.state.hp=1000;
  await stormShot(room,p);
  room.advance(600);
  room.monster("slime-3")!.state.y=1160;
  room.advance(800);
  await until(()=>p.hits.length>=6);
  assert.deepEqual(p.hits.map(h=>h.targetId),[1,2,3,2,2,2].map(n=>"slime-"+n));
});

test("Losing the target during draw cancels the storm before release",async()=>{
  const {room,p}=await field([at(1340)]);
  await p.give(ultRanks);
  await stormShot(room,p);
  room.monster("slime-1")!.state.x=1720;
  room.advance(1550);
  assert.equal(p.bolts.length,0);
  assert.equal(p.hits.length,0);
});

const fireBrand=(room:FieldRoom,p:TestPlayer,requestId=newRequestId(),targetId="slime-1")=>
  sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:BRAND.id,requestId,targetId,aimX:900,aimY:300});

test("Fire starter learns with real points and hits the lock plus the nearest three only, even on a lethal opener",async()=>{
  const {room,p}=await field([1340,1380,1400,1410,1420,1431,1510].map(at));
  const viewer=await join(room,false);
  const rt=room["runtimes"].get(p.sessionId)!;
  assert.equal(p.growths[0]!.skillRanks[BRAND.id],1);
  assert.equal((await p.learn({[BRAND.id]:5})).spent,4);
  assert.equal((await p.learn({[BRAND.id]:11})).reason,"over-cap");
  room.monster("slime-1")!.state.hp=1;
  const id=newRequestId(),mp=rt.growth.mp;
  await fireBrand(room,p,id); await fireBrand(room,p,id);
  assert.equal(rt.growth.mp,mp-skillMpCost(BRAND.id,5));
  room.advance(300);
  assert.equal(p.bolts.length,0);
  room.advance(350);
  await until(()=>p.hits.length>=4 && viewer.hits.length>=4);
  assert.equal(p.bolts.length,1);
  assert.equal(p.bolts[0]!.fireArrow,true);
  assert.equal(p.bolts[0]!.launchedAt-p.actions[0]!.startedAt,305);
  assert.deepEqual(p.hits.map(h=>h.targetId),[1,2,3,4].map(n=>"slime-"+n));
  assert.deepEqual(p.hits.map(h=>h.hitIndex),[0,1,2,3]);
  assert.ok(p.hits.every(h=>h.brand?.x===1340 && h.brand.y===800));
  assert.deepEqual(p.hits,viewer.hits);
  assert.equal(rt.brands.size,3);
  assert.equal(p.hits[0]!.brand?.until,0);
  assert.ok(p.hits[1]!.brand!.until>p.bolts[0]!.launchedAt+FIRE_BRAND.markMs);
  assert.equal(Math.round(brandDamage(5)),32);
  assert.equal(Math.round(brandDamage(5,true)),19);
});

test("Explosion cannot hit through cover or beyond 90. Recasts refresh a single mark per target per archer",async()=>{
  const sight={width:FIRST_MAP.width,height:FIRST_MAP.height,circles:[],rects:[{x0:1400,x1:1425,y0:700,y1:920}]};
  const {room,p}=await field([at(1340),at(1430),{x:1340,y:891},{x:1340,y:890}],sight);
  const rt=room["runtimes"].get(p.sessionId)!;
  const other=await join(room);
  await fireBrand(room,p);
  room.advance(650);
  await until(()=>p.hits.length>=2);
  assert.deepEqual(p.hits.map(h=>h.targetId),["slime-1","slime-4"]);
  const until1=rt.brands.get("slime-1")!.until;
  assert.equal(room["runtimes"].get(other.sessionId)!.brands.size,0);
  assert.equal(ARCHER_BRAND.cooldownMs,2000);
  assert.equal(rt.skillReadyAt.get(BRAND.id),p.actions[0]!.startedAt+2000);
  const mp=rt.growth.mp;
  await fireBrand(room,p);
  await until(()=>p.rejected.some(r=>r.reason==="cooldown"));
  assert.equal(rt.growth.mp,mp);
  room.advance(1350);
  await fireBrand(room,p);
  room.advance(650);
  await until(()=>p.hits.length>=4);
  assert.equal(p.actions[1]!.startedAt-p.actions[0]!.startedAt,2000);
  assert.equal(rt.brands.size,2);
  assert.ok(rt.brands.get("slime-1")!.until>until1);
  room.advance(3100);
  assert.equal(rt.brands.size,0);
  assert.equal(p.hits.filter(h=>h.brand).length,4);
});

test("Brand requires the bow class, a valid target and MP. Invalidated draw leaves no mark",async()=>{
  const {room,p}=await field([at(1390)]);
  const rt=room["runtimes"].get(p.sessionId)!;
  const other=await join(room,false);
  await fireBrand(room,other);
  await until(()=>other.rejected.length>0);
  const mp=rt.growth.mp;
  await fireBrand(room,p,newRequestId(),"missing");
  await until(()=>p.rejected.length===1);
  assert.equal(rt.growth.mp,mp);
  rt.growth.mp=BRAND.mpCost-1;
  await fireBrand(room,p);
  await until(()=>p.rejected.length===2);
  assert.equal(rt.growth.mp,BRAND.mpCost-1);
  rt.growth.mp=mp;
  await fireBrand(room,p);
  room.monster("slime-1")!.state.x=1900;
  room.advance(850);
  assert.equal(p.bolts.length,0);
  assert.equal(rt.brands.size,0);
});

test("Blast samples the pack at impact, not at draw or release",async()=>{
  const {room,p}=await field([at(1420),at(1520),at(1660)]);
  await fireBrand(room,p);
  room.advance(350);
  await until(()=>p.bolts.length===1);
  assert.equal(p.hits.length,0);
  room.monster("slime-1")!.state.x=1450;
  room.monster("slime-2")!.state.x=1710;
  room.monster("slime-3")!.state.x=1535;
  room.advance(350);
  await until(()=>p.hits.length>=2);
  assert.deepEqual(p.hits.map(h=>h.targetId),["slime-1","slime-3"]);
  assert.ok(p.hits.every(h=>h.brand?.x===1450 && h.brand.y===800));
});

test("Full 120 MP allows nineteen fire casts (10 MP each since G4.38) at 2s intervals, then the next needs recovery",async()=>{
  const {room,p}=await field([at(1330)]);
  const rt=room["runtimes"].get(p.sessionId)!;
  // Keep both combatants alive for the full test without a level-up, respawn or kill refund.
  room.monster("slime-1")!.state.hp=2000;
  rt.state.hp=2000;
  assert.equal(rt.growth.mp,120);
  for(let i=0;i<19;i++){
    await fireBrand(room,p);
    assert.equal(rt.growth.mp,110-6*i);
    room.advance(2000);
  }
  assert.equal(rt.growth.mp,6);
  await fireBrand(room,p);
  await until(()=>p.rejected.some(r=>r.reason==="no-mp"));
  assert.equal(rt.growth.mp,6);
  assert.equal(p.bolts.length,19);
  room.advance(2000);
  await fireBrand(room,p);
  assert.equal(rt.growth.mp,0);
});

const rainShot=(room:FieldRoom,p:TestPlayer,requestId=newRequestId(),targetId="slime-1")=>
  sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:RAIN.id,requestId,targetId,aimX:1100,aimY:550});
const fireRanks={[BRAND.id]:5,[RAIN.id]:1};

test("Rain gates on Brand 5, persists and requires MP, a target and a separate cooldown",async()=>{
  const {room,p}=await field([at(1340)]);
  const rt=room["runtimes"].get(p.sessionId)!;
  assert.equal((await p.learn({[RAIN.id]:1})).reason,"needs-prerequisite");
  assert.equal((await p.learn(fireRanks)).spent,5);
  assert.equal(rt.growth.snapshot(rt.state.level).skillRanks[RAIN.id],1);
  await rainShot(room,p,newRequestId(),"missing");
  await until(()=>p.rejected.length===1);
  assert.equal(rt.growth.mp,120);
  rt.growth.mp=RAIN.mpCost-1;
  await rainShot(room,p);
  await until(()=>p.rejected.some(r=>r.reason==="no-mp"));
  rt.growth.mp=120;
  const id=newRequestId();
  await rainShot(room,p,id); await rainShot(room,p,id);
  assert.equal(rt.growth.mp,120-RAIN.mpCost);
  room.advance(650);
  await until(()=>p.bolts.length===1);
  assert.equal(p.hits.length,0);
  assert.equal(rt.skillReadyAt.get(RAIN.id),p.actions[0]!.startedAt+ARCHER_RAIN.cooldownMs);
  await rainShot(room,p);
  await until(()=>p.rejected.some(r=>r.reason==="cooldown"));
  await fireBrand(room,p);
  await until(()=>p.actions.some(a=>a.moveId===BRAND.id));
  assert.equal(p.bolts.length,1);
});

test("Rain lands three times at the release point and is identical for observers",async()=>{
  const {room,p}=await field([1340,1400,1450,1500,1510,1530].map(at));
  const viewer=await join(room,false);
  await p.give({...fireRanks,[RAIN.id]:5});
  await rainShot(room,p);
  room.advance(350);
  await until(()=>p.bolts.length===1);
  assert.deepEqual(p.bolts[0]!.rain,{x:1340,y:800,flightMs:FIRE_RAIN.flightMs});
  assert.equal(p.bolts[0]!.launchedAt-p.actions[0]!.startedAt,305);
  await walk(room,p,1,-1);
  room.advance(450);
  await until(()=>p.hits.length>=4);
  assert.equal(p.hits.length,4);
  room.advance(300);
  assert.equal(p.hits.length,4);
  room.advance(100);
  await until(()=>p.hits.length>=8);
  assert.equal(p.hits.length,8);
  room.advance(350);
  await until(()=>p.hits.length>=12 && viewer.hits.length>=12);
  assert.deepEqual(viewer.bolts,p.bolts);
  assert.deepEqual(viewer.hits,p.hits);
  assert.equal(p.hits.length,12);
  for(const i of [0,1,2]){
    const wave=p.hits.filter(h=>h.hitIndex===i);
    assert.deepEqual(wave.map(h=>h.targetId),["slime-1","slime-2","slime-3","slime-4"]);
    assert.ok(wave.every(h=>!h.brand && h.damage===rainDamage(5,i,ARCHER_BASIC.beats[0].damage)));
  }
  assert.ok(room.state.players.get(p.sessionId)!.x<1000);
});

test("Rain respects cover, the 180-unit edge and a monster leaving after wave one",async()=>{
  const sight={width:FIRST_MAP.width,height:FIRST_MAP.height,circles:[],rects:[{x0:1400,x1:1425,y0:700,y1:920}]};
  const {room,p}=await field([at(1340),at(1460),{x:1340,y:980},{x:1340,y:981}],sight);
  await p.give(fireRanks);
  await rainShot(room,p);
  room.advance(800);
  await until(()=>p.hits.length>=2);
  room.monster("slime-1")!.state.x=1700;
  room.advance(350);
  await until(()=>p.hits.length>=3);
  room.advance(400);
  await until(()=>p.hits.length>=4);
  assert.deepEqual(p.hits.map(h=>h.targetId),["slime-1","slime-3","slime-3","slime-3"]);
});

test("Rain follows the Archer's equipment, not a flat amount per wave",async()=>{
  const {room,p}=await field([at(1340)]);
  await p.give({...fireRanks,[RAIN.id]:2});
  const rt=room["runtimes"].get(p.sessionId)!;
  rt.growth.gearBonus={...rt.growth.gearBonus,atk:referenceCombatStats().atk};
  room.monster("slime-1")!.state.hp=1000;
  await rainShot(room,p);
  room.advance(1700);
  await until(()=>p.hits.length>=3);
  assert.deepEqual(p.hits.map(h=>h.damage),[15,15,15]); // 34 × 132% once rounded
  assert.deepEqual(p.hits.map(h=>h.hitIndex),[0,1,2]);
});

test("Rain rounds the combined percentage against one normal arrow at all ranks",()=>{
  assert.deepEqual([1,2,5,10].map(rainPercent),[41,44,53,68]);
  for(let rank=1;rank<=RAIN.maxRank;rank++) for(const arrow of [17,18,20,25,37,100]){
    const total=[0,1,2].reduce((n,i)=>n+rainDamage(rank,i,arrow),0);
    assert.equal(total,Math.round(arrow*3*rainPercent(rank)/100));
  }
});

test("Rain finishes all three beats when the next draw starts during the last fall",async()=>{
  const {room,p}=await field([at(1340)]);
  await p.give(fireRanks);
  room.monster("slime-1")!.state.hp=1000;
  await rainShot(room,p);
  room.advance(ARCHER_RAIN.cooldownMs);
  await until(()=>p.hits.length===2);
  await rainShot(room,p);
  room.advance(1700);
  await until(()=>p.hits.length>=6);
  assert.equal(p.bolts.length,2);
  for(const shot of p.bolts){
    assert.deepEqual(p.hits.filter(h=>h.actionId===shot.actionId).map(h=>h.hitIndex),[0,1,2]);
  }
});

const emberRanks = { [BRAND.id]:5, [RAIN.id]:5, [EMBER.id]:3 };

test("Ember needs Brand 5, survives a save, costs no MP and cannot be cast",async()=>{
  const {room,p}=await field([at(1340)]);
  const rt=room["runtimes"].get(p.sessionId)!;
  assert.equal((await p.learn({[BRAND.id]:4,[EMBER.id]:1})).reason,"needs-prerequisite");
  assert.equal((await p.learn({...emberRanks,[EMBER.id]:6})).reason,"over-cap");
  const id=newRequestId(), initial=rt.growth.mp;
  const result=await p.learn(emberRanks,id);
  assert.equal(result.spent,12);
  assert.equal((await p.learn(emberRanks,id)).repeated,true);
  const fresh=ninePoints(new GrowthSeat(await services.save.loadGrowth(rt.playerId),rt.state.level));
  fresh.archerTrial=true;
  assert.equal(fresh.snapshot(rt.state.level).skillRanks[EMBER.id],3);
  assert.equal(fresh.snapshot(rt.state.level).skillPoints,result.growth.skillPoints);
  await sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:EMBER.id,requestId:newRequestId(),targetId:"slime-1",aimX:0,aimY:0});
  await until(()=>p.rejected.length===1);
  assert.equal(p.rejected[0]!.reason,"unknown-skill");
  assert.equal(p.actions.length,0);
  assert.equal(rt.growth.mp,initial);
});

test("Ember ignites the owner's marked victims once per Rain cast, including overlapping casts",async()=>{
  const {room,p}=await field([1340,1370,1400,1470].map(at));
  const viewer=await join(room,false);
  await p.give(emberRanks);
  for(let i=1;i<=4;i++) room.monster("slime-"+i)!.state.hp=1000;
  const rt=room["runtimes"].get(p.sessionId)!;
  await fireBrand(room,p);
  room.advance(650);
  await until(()=>p.hits.length>=3);
  assert.equal(p.hits.length,3);
  assert.ok(p.hits.every(h=>h.brand && !h.emberPct));
  const before=rt.growth.mp;
  const req=newRequestId();
  await rainShot(room,p,req); await rainShot(room,p,req);
  assert.equal(rt.growth.mp,before-skillMpCost(RAIN.id,emberRanks[RAIN.id]!));
  room.advance(ARCHER_RAIN.cooldownMs);
  await rainShot(room,p);
  room.advance(1650);
  await until(()=>p.hits.length>=27 && viewer.hits.length>=27);
  assert.equal(p.hits.length,27);
  assert.deepEqual(p.hits,viewer.hits);
  for(const shot of p.bolts.filter(b=>b.rain)){
    const hits=p.hits.filter(h=>h.actionId===shot.actionId);
    const bonus=hits.filter(h=>h.emberPct);
    assert.equal(hits.length,12);
    assert.deepEqual(bonus.map(h=>h.targetId).sort(),["slime-1","slime-2","slime-3"]);
    // rain rank 5: 17 × 53% a wave · ember rank 3: +17 × 20%
    assert.ok(bonus.every(h=>h.emberPct===20 && h.hitIndex===0 && h.damage===12));
    assert.ok(hits.filter(h=>!h.emberPct).every(h=>h.damage===9));
    assert.ok(hits.every(h=>!h.brand));
  }
});

test("Ember checks each Archer's own brand, excludes wind and expired marks",async()=>{
  const {room,p}=await field([at(1340)]);
  const other=await join(room);
  await p.give(emberRanks);
  await other.give(emberRanks);
  await fireBrand(room,p); room.advance(650);
  await rainShot(room,other);
  await fireVolley(room,p);
  room.advance(1700);
  await until(()=>p.hits.length>=7);
  assert.ok(p.hits.every(h=>!h.emberPct));
  room.advance(1400);
  await rainShot(room,p); room.advance(1650);
  await until(()=>p.hits.length>=10);
  assert.ok(p.hits.every(h=>!h.emberPct));
});

test("Ember adds a normal-arrow share to repeat Brand before refresh, never to a fresh spawn",async()=>{
  const {room,p}=await field([at(1340),at(1380)]);
  await p.give(emberRanks);
  const rt=room["runtimes"].get(p.sessionId)!;
  rt.growth.gearBonus={...rt.growth.gearBonus,atk:referenceCombatStats().atk};
  for(const id of ["slime-1","slime-2"]) room.monster(id)!.state.hp=1000;
  await fireBrand(room,p); room.advance(2000);
  const first=rt.brands.get("slime-1")!.until;
  room.monster("slime-2")!.spawnSeq++;
  await fireBrand(room,p); room.advance(700);
  await until(()=>p.hits.length>=4);
  assert.equal(p.hits[2]!.damage,71); // 34 × 190% + 34 × 20%
  assert.equal(p.hits[2]!.emberPct,20);
  assert.ok(p.hits[2]!.brand!.until>first);
  assert.equal(p.hits[3]!.damage,38); // ตัวเพิ่งเกิด: ส่วนกระจายระดับ 5 ไม่มีของแถมเชื้อใต้เถ้า
  assert.equal(p.hits[3]!.emberPct,undefined);
});

const burstRanks = {[BRAND.id]:5,[RAIN.id]:5,[EMBER.id]:5,[BURST.id]:3};
const kindle=(room:FieldRoom,p:TestPlayer,requestId=newRequestId())=>
  sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:BURST.id,requestId,aimX:0,aimY:0});

test("Burst is an instant self buff with two gates, a saved rank, one payment and independent cooldown",async()=>{
  const {room,p}=await field([]);
  const other=await join(room,false);
  const rt=room["runtimes"].get(p.sessionId)!;
  await kindle(room,p); await kindle(room,other);
  await until(()=>p.rejected.length===1 && other.rejected.length===1);
  assert.equal(p.rejected[0]!.reason,"not-learned");
  assert.equal(other.rejected[0]!.reason,"unknown-skill");
  for (const id of [RAIN.id,EMBER.id]) {
    const ranks:Record<string,number>={...burstRanks,[id]:4,[BURST.id]:1};
    assert.equal((await p.learn(ranks)).reason,"needs-prerequisite");
  }
  assert.equal((await p.learn({...burstRanks,[BURST.id]:6})).reason,"over-cap");
  assert.equal((await p.learn({...burstRanks,[BURST.id]:1})).spent,15);
  await p.give({[BURST.id]:3});
  const fresh=ninePoints(new GrowthSeat(await services.save.loadGrowth(rt.playerId),rt.state.level));
  fresh.archerTrial=true;
  assert.equal(fresh.snapshot(rt.state.level).skillRanks[BURST.id],3);
  rt.growth.mp=7;
  await kindle(room,p);
  await until(()=>p.rejected.length===2);
  assert.equal(p.rejected[1]!.reason,"no-mp");
  assert.equal(rt.state.burstUntil,0);
  rt.growth.mp=60;
  const id=newRequestId();
  await kindle(room,p,id); await kindle(room,p,id); await kindle(room,p);
  await until(()=>p.rejected.length===3);
  assert.equal(p.rejected[2]!.reason,"cooldown");
  assert.equal(rt.state.burstRank,3);
  assert.equal(rt.state.burstUntil-room["now"],7000);
  assert.equal(rt.state.burstReadyAt-room["now"],16000);
  assert.equal(rt.growth.mp,60-skillMpCost(BURST.id,3));
  assert.equal(p.actions.length,0);
  assert.equal(room.state.players.get(other.sessionId)!.burstUntil,0);
  const first=rt.state.burstUntil;
  room.advance(FIRE_BURST.cooldownMs-50);
  await kindle(room,p);
  await until(()=>p.rejected.length===4);
  assert.equal(p.rejected[3]!.reason,"cooldown");
  assert.equal(rt.state.burstUntil,first);
  room.advance(50);
  await kindle(room,p);
  assert.equal(rt.state.burstUntil,first+16000);
  rt.state.hp=0;
  room["onPlayerKilled"](rt);
  assert.equal(rt.state.burstUntil,0);
  assert.equal(rt.state.burstReadyAt,0);
});

test("Burst resolves after Brand's full hit list, nearest three only, no secondary chains or extra marks",async()=>{
  const {room,p}=await field([1340,1388,1440,1490,1520,1530].map(at));
  const watcher=await join(room,false);
  await p.give(burstRanks);
  room.monster("slime-1")!.state.hp=1;
  room.monster("slime-3")!.state.hp=1;
  await fireBrand(room,p);
  room.advance(200);
  await kindle(room,p);
  room.advance(500);
  await until(()=>p.hits.length>=5 && watcher.hits.length>=5);
  assert.deepEqual(p.hits,watcher.hits);
  assert.equal(p.hits.length,5);
  assert.deepEqual(p.hits.map(h=>h.targetId),[1,2,2,3,4].map(i=>"slime-"+i));
  assert.deepEqual(p.hits.filter(h=>h.burst).map(h=>h.burst),[at(1340)]);
  const blast=p.hits.filter(h=>h.burstHit);
  assert.deepEqual(blast.map(h=>h.damage),[9,1,9]);
  assert.ok(blast.every(h=>!h.brand && !h.emberPct && !h.burst && h.hitIndex>=4));
  assert.deepEqual(p.hits.filter(h=>h.killed).map(h=>h.targetId),["slime-1","slime-3"]);
});

test("Burst cannot pass a wall or its radius and still cues on an isolated kill",async()=>{
  const sight={width:FIRST_MAP.width,height:FIRST_MAP.height,circles:[],rects:[{x0:1400,x1:1425,y0:700,y1:920}]};
  const {room,p}=await field([at(1340),at(1460),{x:1340,y:1001}],sight);
  await p.give(burstRanks);
  await kindle(room,p);
  room.monster("slime-1")!.state.hp=1;
  await fireBrand(room,p); room.advance(700);
  await until(()=>p.hits.length>0);
  assert.equal(p.hits.length,1);
  assert.deepEqual(p.hits[0]!.burst,at(1340));
});

test("Burst caps simultaneous Rain kills per shooter and rearms for the next shower",async()=>{
  const {room,p}=await field([1340,1370,1410,1450].map(at));
  await p.give({...burstRanks,[BURST.id]:1});
  await kindle(room,p);
  for (const id of [1,2]) room.monster("slime-"+id)!.state.hp=1;
  await rainShot(room,p); room.advance(1650);
  await until(()=>p.hits.length>=10);
  assert.equal(p.hits.filter(h=>h.burst).length,1);
  assert.deepEqual(p.hits.filter(h=>h.burstHit).map(h=>h.damage),[6,6]);
  room.monster("slime-3")!.state.hp=1;
  await rainShot(room,p,newRequestId(),"slime-3"); room.advance(1650);
  await until(()=>p.hits.filter(h=>h.burstHit).length>=3);
  assert.equal(p.hits.filter(h=>h.burst).length,2);
  assert.equal(p.hits.filter(h=>h.burstHit).length,3);
});

test("Burst excludes other Archers and arrows that land after expiry",async()=>{
  const {room,p}=await field([1340,1360].map(at));
  const other=await join(room);
  await p.give(burstRanks);
  await kindle(room,p);
  room.monster("slime-1")!.state.hp=1;
  await fireBrand(room,other); room.advance(700);
  room.state.players.get(p.sessionId)!.burstUntil=room["now"]+400;
  room.monster("slime-2")!.state.hp=1;
  await fireBrand(room,p,newRequestId(),"slime-2"); room.advance(700);
  await until(()=>p.hits.filter(h=>h.killed).length===2);
  assert.ok(p.hits.every(h=>!h.burst && !h.burstHit));
});

test("A normal arrow gains 10% while Burst is active and can ignite a pack without a fire combo",async()=>{
  // (G3.9) ตัวที่สองอยู่นอกวงกระจายของลูกธนู (90 + ตัว 22) แต่ยังอยู่ในวงระเบิด 200
  const {room,p}=await field([1340,1480].map(at));
  await p.give(burstRanks);
  const basic=()=>sendAndWait(room,p,C2S.attack,{kind:"basic",requestId:newRequestId(),targetId:"slime-1",aimX:0,aimY:0});
  await basic(); room.advance(700);
  await until(()=>p.hits.length===1);
  assert.equal(p.hits[0]!.damage,17);
  await kindle(room,p);
  room.monster("slime-1")!.state.hp=19;
  await basic(); room.advance(700);
  await until(()=>p.hits.length>=3);
  assert.equal(p.hits[1]!.damage,19);
  assert.ok(p.hits[1]!.burst);
  assert.equal(p.hits[2]!.burstHit,true);
  assert.equal(p.hits[2]!.damage,9,"secondary does not double-dip on the basic bonus");
});

for (const [label,shootWind] of [["Volley",fireVolley],["Pierce",shoot],["Tempest",stormShot]] as const) {
  test(label+" kills with Burst add exactly one blast without losing wind hits",async()=>{
    const {room,p}=await field([1340,1400,1440].map(at));
    if (label==="Tempest") {
      // Trial budget is nine, both complete branches cost ten. Isolate this future combination.
      await p.give({...wingRanks,[WING.id]:1,[TEMPEST.id]:1});
      const me=room.state.players.get(p.sessionId)!;
      me.burstRank=1;
      me.burstUntil=room["now"]+burstDurationMs(1);
    } else {
      await p.give({...burstRanks,[BURST.id]:1,...ranks});
      await kindle(room,p);
    }
    room.monster("slime-1")!.state.hp=1;
    await shootWind(room,p); room.advance(1650);
    await until(()=>p.hits.filter(h=>h.burstHit).length>=2);
    assert.equal(p.hits.filter(h=>h.burst).length,1);
    for (const id of ["slime-2","slime-3"]) {
      const hits=p.hits.filter(h=>h.targetId===id);
      assert.equal(hits.filter(h=>h.burstHit).length,1);
      assert.ok(hits.some(h=>!h.burstHit));
      assert.equal(new Set(hits.map(h=>h.hitIndex)).size,hits.length);
    }
  });
}

const plant=(room:FieldRoom,p:TestPlayer,id=newRequestId(),targetId="slime-1")=>
  sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:SEED.id,requestId:id,targetId,aimX:0,aimY:0});

test("Burst lasts 5/6/7/8/10 seconds at cast rank, with 16 seconds between activations",async()=>{
  const {room,p}=await field([]);
  const me=room.state.players.get(p.sessionId)!;
  for(const [i,seconds] of [5,6,7,8,10].entries()){
    await p.give({...burstRanks,[BURST.id]:i+1});
    await kindle(room,p);
    const start=room["now"];
    assert.equal(me.burstRank,i+1);
    assert.equal(me.burstUntil-start,seconds*1000);
    assert.equal(me.burstReadyAt-start,16_000);
    room.advance(seconds*1000);
    await kindle(room,p);
    await until(()=>p.rejected.length===i+1);
    assert.equal(p.rejected[i]!.reason,"cooldown");
    room.advance(16_000-seconds*1000);
  }
});

test("Seed is free at rank one, costs 6 MP once and marks only the two nearest neighbours",async()=>{
  const {room,p}=await field([1340,1450,1410,1370,1490].map(at));
  const rt=room["runtimes"].get(p.sessionId)!;
  assert.equal(p.growths[0]!.skillRanks[SEED.id],1);
  const before=rt.growth.mp, id=newRequestId();
  await plant(room,p,id); await plant(room,p,id);
  assert.equal(rt.growth.mp,before-6);
  room.advance(600);
  await until(()=>p.hits.length>=3);
  assert.equal(p.bolts.length,1);
  assert.equal(p.bolts[0]!.seedArrow,true);
  assert.equal(p.bolts[0]!.launchedAt-p.actions[0]!.startedAt,305);
  assert.deepEqual(p.hits.map(h=>[h.targetId,h.damage]),[["slime-1",15],["slime-4",8],["slime-3",8]]);
  assert.ok(p.hits.every(h=>h.seed?.casterId===p.sessionId && h.seed.until>room["now"] && !h.brand));
  assert.equal(rt.seeds.size,3);
  assert.equal(rt.brands.size,0);
  const prev=rt.seeds.get("slime-1")!.until;
  await plant(room,p); room.advance(650);
  await until(()=>p.hits.length>=6);
  assert.ok(rt.seeds.get("slime-1")!.until>prev);
  assert.equal(rt.seeds.size,3);
  room.advance(SEED_POD.markMs);
  assert.equal(rt.seeds.size,0);
});

test("Seed ownership, death, cover and range are independent from other players and fire",async()=>{
  const sight={width:FIRST_MAP.width,height:FIRST_MAP.height,circles:[],rects:[{x0:1400,x1:1425,y0:700,y1:920}]};
  const {room,p}=await field([at(1340),at(1430),{x:1340,y:946},{x:1340,y:945}],sight);
  const other=await join(room);
  const rt=room["runtimes"].get(p.sessionId)!, ally=room["runtimes"].get(other.sessionId)!;
  await plant(room,p); room.advance(650);
  await until(()=>p.hits.length>=2);
  assert.deepEqual(p.hits.map(h=>h.targetId),["slime-1","slime-4"]);
  const original=rt.seeds.get("slime-1")!.until;
  assert.equal(ally.seeds.size,0);
  await plant(room,other); room.advance(650);
  assert.equal(rt.seeds.get("slime-1")!.until,original);
  assert.ok(ally.seeds.get("slime-1")!.until>original);
  rt.state.hp=0;
  room["onPlayerKilled"](rt);
  assert.equal(rt.seeds.size,0);
  assert.ok(ally.seeds.has("slime-1"));
});

test("Seed costs and class gates are authoritative, and a seed kill can trigger Burst",async()=>{
  const {room,p}=await field([1340,1500].map(at));
  const warrior=await join(room,false);
  await plant(room,warrior);
  await until(()=>warrior.rejected.length>0);
  assert.equal(warrior.rejected[0]!.reason,"unknown-skill");
  const rt=room["runtimes"].get(p.sessionId)!;
  rt.growth.mp=3;
  await plant(room,p);
  await until(()=>p.rejected.length>0);
  assert.equal(p.rejected[0]!.reason,"no-mp");
  assert.equal(rt.seeds.size,0);
  rt.growth.mp=90;
  await p.give({...burstRanks,[SEED.id]:3});
  room.monster("slime-1")!.state.hp=1;
  await kindle(room,p);
  await plant(room,p); room.advance(650);
  await until(()=>p.hits.length>=2);
  assert.equal(p.hits[0]!.seed!.until,0);
  assert.ok(p.hits[0]!.burst);
  assert.equal(p.hits[1]!.burstHit,true);
  assert.equal(p.hits[1]!.seed,undefined);
  assert.equal(rt.seeds.size,0);
});

const garden={[SEED.id]:5,[THORNS.id]:1};
const bloom=(room:FieldRoom,p:TestPlayer,targetId="slime-1",requestId=newRequestId())=>
  sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:THORNS.id,requestId,targetId,aimX:0,aimY:0});

test("Thorns requires Seed 5, charges once and respects cooldown, walls and the exact edge",async()=>{
  const sight={width:FIRST_MAP.width,height:FIRST_MAP.height,circles:[],rects:[{x0:1400,x1:1425,y0:700,y1:920}]};
  const {room,p}=await field([at(1340),at(1430),{x:1340,y:991},{x:1340,y:990}],sight);
  const rt=room["runtimes"].get(p.sessionId)!;
  await bloom(room,p); await until(()=>p.rejected.length===1);
  assert.equal(p.rejected[0]!.reason,"not-learned");
  assert.equal((await p.learn({[THORNS.id]:1})).reason,"needs-prerequisite");
  assert.equal((await p.learn({...garden,[SEED.id]:4})).reason,"needs-prerequisite");
  assert.equal((await p.learn(garden)).spent,5);
  const other=await join(room,false);
  await bloom(room,other); await until(()=>other.rejected.length===1);
  assert.equal(other.rejected[0]!.reason,"unknown-skill");
  rt.growth.mp=9;
  await bloom(room,p); await until(()=>p.rejected.length===2);
  assert.equal(p.rejected[1]!.reason,"no-mp");
  rt.growth.mp=80;
  const id=newRequestId();
  await bloom(room,p,"slime-1",id); await bloom(room,p,"slime-1",id);
  assert.equal(rt.growth.mp,70);
  room.advance(650);
  await until(()=>p.hits.length>=2);
  assert.equal(p.bolts.length,1);
  assert.equal(p.bolts[0]!.thornArrow,true);
  assert.equal(p.bolts[0]!.launchedAt-p.actions[0]!.startedAt,ARCHER_THORNS.beats[0].atMs);
  assert.deepEqual(p.hits.map(h=>[h.targetId,h.damage,h.thorns?.combo]),[["slime-1",14,false],["slime-4",14,false]]);
  await bloom(room,p); await until(()=>p.rejected.length===3);
  assert.equal(p.rejected[2]!.reason,"cooldown");
  room.advance(550);
  await bloom(room,p); room.advance(650);
  await until(()=>p.bolts.length>=2);
  assert.equal(p.actions[1]!.startedAt-p.actions[0]!.startedAt,1200);
});

test("A single lock seed boosts all four hits, even on a lethal opener. Adjacent seeds stay on survivors",async()=>{
  const {room,p}=await field([1340,1450,1410,1370,1490].map(at));
  const other=await join(room);
  await p.give(garden);
  const rt=room["runtimes"].get(p.sessionId)!;
  await plant(room,p); room.advance(650);
  await until(()=>p.hits.length>=3);
  assert.equal(rt.seeds.size,3);
  room.monster("slime-1")!.state.hp=1;
  await bloom(room,p); room.advance(650);
  await until(()=>other.hits.length>=7);
  const hits=p.hits.filter(h=>h.thorns);
  assert.equal(hits.length,THORN_BLOOM.targets);
  assert.equal(hits[0]!.killed,true);
  assert.deepEqual(hits.map(h=>h.damage),[1,19,19,19]);
  assert.equal(new Set(hits.map(h=>h.targetId)).size,4);
  assert.ok(hits.every(h=>h.thorns!.combo && h.thorns!.casterId===p.sessionId && !h.seed));
  assert.deepEqual(hits,other.hits.filter(h=>h.thorns));
  assert.equal(rt.seeds.has("slime-1"),false);
  assert.deepEqual([...rt.seeds.keys()].sort(),["slime-3","slime-4"]);
});

test("Thorns consumes only the shooter's seed and does not reuse it or borrow a neighbouring seed",async()=>{
  const {room,p}=await field([1340,1420].map(at));
  const other=await join(room);
  await p.give(garden);
  await other.give(garden);
  const rt=room["runtimes"].get(p.sessionId)!;
  for(const id of ["slime-1","slime-2"]) room.monster(id)!.state.hp=300;
  await plant(room,p); room.advance(650);
  await bloom(room,other); room.advance(650);
  assert.ok(rt.seeds.has("slime-1"));
  await bloom(room,p); room.advance(650);
  assert.ok(!rt.seeds.has("slime-1") && rt.seeds.has("slime-2"));
  room.advance(550);
  await bloom(room,p); room.advance(650);
  await until(()=>p.hits.length>=8);
  assert.deepEqual(p.hits.filter(h=>h.thorns).map(h=>h.thorns!.combo),[false,false,true,true,false,false]);
});

test("Thorns checks a pod at impact, never at cast or on a recycled spawn",async()=>{
  const {room,p}=await field([at(1340)]);
  await p.give(garden);
  const rt=room["runtimes"].get(p.sessionId)!;
  const m=room.monster("slime-1")!;
  rt.seeds.set(m.id,{until:room["now"]+400,spawn:m.spawnSeq});
  await bloom(room,p); room.advance(1200);
  rt.seeds.set(m.id,{until:room["now"]+3000,spawn:m.spawnSeq-1});
  await bloom(room,p); room.advance(650);
  await until(()=>p.hits.length>=2);
  assert.deepEqual(p.hits.map(h=>h.thorns?.combo),[false,false]);
  assert.deepEqual([thornPercent(10,false),thornPercent(10,true)],[135,165]);
});

test("Cancel before release preserves the seed. A launched arrow still blooms after unlocking",async()=>{
  const {room,p}=await field([at(1390)]);
  const rt=room["runtimes"].get(p.sessionId)!;
  await p.give(garden);
  await plant(room,p); room.advance(650);
  await until(()=>p.hits.length===1);
  const expires=rt.seeds.get("slime-1")!.until;
  await bloom(room,p); room.advance(150);
  await sendAndWait(room,p,C2S.mageCancel,{});
  room.advance(1050);
  assert.equal(p.bolts.length,1);
  assert.equal(rt.seeds.get("slime-1")!.until,expires);
  await bloom(room,p); room.advance(350);
  await until(()=>p.bolts.length>=2);
  await sendAndWait(room,p,C2S.mageCancel,{});
  room.advance(350);
  await until(()=>p.hits.length===2);
  assert.equal(p.hits[1]!.thorns?.combo,true);
  assert.equal(rt.seeds.size,0);
});

const grove = {[SEED.id]:5,[THORNS.id]:1,[DEW.id]:5};

test("Dew requires Seed 5, saves its rank and rejects manual casts",async()=>{
  const {room,p}=await field([at(1340)]);
  const rt=room["runtimes"].get(p.sessionId)!;
  assert.equal((await p.learn({[SEED.id]:4,[DEW.id]:1})).reason,"needs-prerequisite");
  assert.equal((await p.learn({...grove,[DEW.id]:6})).reason,"over-cap");
  const result=await p.learn(grove);
  assert.equal(result.spent,10);
  const seat=ninePoints(new GrowthSeat(await services.save.loadGrowth(rt.playerId),rt.state.level));
  seat.archerTrial=true;
  assert.equal(seat.snapshot(rt.state.level).skillRanks[DEW.id],5);
  const before=rt.growth.mp;
  await sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:DEW.id,requestId:newRequestId(),targetId:"slime-1",aimX:0,aimY:0});
  await until(()=>p.rejected.length===1);
  assert.equal(p.rejected[0]!.reason,"unknown-skill");
  assert.equal(rt.growth.mp,before);
  assert.equal(rt.dewShots,0);
});

for(const [rank,count] of [[1,9],[2,8],[3,7],[4,6],[5,5]] as const){
  test(`Dew rank ${rank} heals once in ${count} plant casts across many targets, counting a lethal final shot`,async()=>{
    const {room,p}=await field([1340,1370,1400,1410].map(at));
    const rt=room["runtimes"].get(p.sessionId)!;
    const ally=await join(room);
    await p.give({...grove,[DEW.id]:rank});
    for(const id of ["slime-1","slime-2","slime-3","slime-4"]) {
      const mob=room.monster(id)!;
      mob.state.hp=1000;
      mob.stun(room["now"]+10000); // Isolate the heal from simultaneous retaliation.
    }
    for(let i=1;i<count;i++){
      if(i%2) await plant(room,p);
      else await bloom(room,p);
      room.advance(650);
      assert.equal(rt.dewShots,i);
    }
    assert.equal(dewInterval(rank),count);
    assert.ok(!p.hits.some(h=>h.dew));
    rt.state.maxHp=150;
    rt.state.hp=123;
    rt.lastDamagedAt=room["now"];
    rt.growth.mp=60;
    room.monster("slime-1")!.state.hp=1;
    const id=newRequestId();
    await plant(room,p,id); await plant(room,p,id);
    room.advance(650);
    await until(()=>p.hits.some(h=>h.dew)&&ally.hits.some(h=>h.dew));
    assert.equal(rt.dewShots,0);
    const procs=p.hits.filter(h=>h.dew);
    assert.equal(procs.length,1);
    assert.equal(procs[0]!.killed,true);
    assert.deepEqual(procs[0]!.dew,{casterId:p.sessionId,hp:3,mp:2}); // 2% of 150
    assert.deepEqual(ally.hits.filter(h=>h.dew),procs);
    assert.equal(rt.state.hp,126);
    assert.equal(room["runtimes"].get(ally.sessionId)!.dewShots,0);
  });
}

test("Dew skips unrelated and cancelled casts, reports actual capped gains and resets on death",async()=>{
  const {room,p}=await field([at(1340)]);
  const rt=room["runtimes"].get(p.sessionId)!;
  await plant(room,p); room.advance(650);
  assert.equal(rt.dewShots,0);
  await p.give(grove);
  await sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:BRAND.id,requestId:newRequestId(),targetId:"slime-1",aimX:0,aimY:0});
  room.advance(650);
  await sendAndWait(room,p,C2S.attack,{kind:"basic",requestId:newRequestId(),targetId:"slime-1",aimX:0,aimY:0});
  room.advance(700);
  assert.equal(rt.dewShots,0);
  rt.dewShots=4;
  await plant(room,p); room.advance(100);
  await sendAndWait(room,p,C2S.mageCancel,{});
  room.advance(550);
  assert.equal(rt.dewShots,4);
  rt.state.hp=rt.state.maxHp;
  await bloom(room,p); room.advance(650);
  await until(()=>p.hits.some(h=>h.dew));
  assert.deepEqual(p.hits.find(h=>h.dew)!.dew,{casterId:p.sessionId,hp:0,mp:2});
  assert.equal(rt.dewShots,0);
  rt.dewShots=4; rt.state.maxHp=220; rt.state.hp=219; rt.lastDamagedAt=room["now"];
  await plant(room,p); rt.growth.mp=rt.growth.maxMp;
  room.advance(650);
  await until(()=>p.hits.filter(h=>h.dew).length===2);
  assert.deepEqual(p.hits.filter(h=>h.dew)[1]!.dew,{casterId:p.sessionId,hp:1,mp:0});
  assert.equal(rt.state.hp,rt.state.maxHp);
  assert.equal(rt.growth.mp,rt.growth.maxMp);
  rt.dewShots=3; rt.state.hp=0; room["onPlayerKilled"](rt);
  assert.equal(rt.dewShots,0);
});

const rootPlan = {[SEED.id]:5,[THORNS.id]:5,[DEW.id]:5,[ROOTS.id]:3};
const bindRoots=(room:FieldRoom,p:TestPlayer,requestId=newRequestId())=>
  sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:ROOTS.id,requestId,aimX:1,aimY:0});

test("Roots checks both prerequisites, MP and request replay, and shields without a target",async()=>{
  const {room,p}=await field([at(1500)]);
  const rt=room["runtimes"].get(p.sessionId)!;
  const other=await join(room,false);
  await bindRoots(room,p); await bindRoots(room,other);
  await until(()=>p.rejected.length===1 && other.rejected.length===1);
  assert.equal(p.rejected[0]!.reason,"not-learned");
  assert.equal(other.rejected[0]!.reason,"unknown-skill");
  for (const id of [THORNS.id,DEW.id]) assert.equal((await p.learn({...rootPlan,[ROOTS.id]:1,[id]:4})).reason,"needs-prerequisite");
  assert.equal((await p.learn({...rootPlan,[ROOTS.id]:6})).reason,"over-cap");
  assert.equal((await p.learn({...rootPlan,[ROOTS.id]:1})).spent,15);
  await p.give({[ROOTS.id]:3});
  rt.growth.mp=7;
  await bindRoots(room,p); await until(()=>p.rejected.length===2);
  assert.equal(p.rejected[1]!.reason,"no-mp");
  assert.equal(rt.state.rootShield,0);
  rt.growth.mp=40;
  const id=newRequestId();
  await bindRoots(room,p,id); await bindRoots(room,p,id);
  const start=room["now"];
  assert.equal(rt.growth.mp,40-skillMpCost(ROOTS.id,3));
  assert.equal(rt.state.rootShield,8);
  assert.equal(rt.state.rootsReadyAt,start+10000);
  assert.equal(rt.state.rootShieldUntil,start+4000);
  assert.equal(room.state.players.get(other.sessionId)!.rootShield,0);
  assert.equal(room.monster("slime-1")!.state.rootUntil,0);
  assert.equal(p.bolts.length,0);
  await bindRoots(room,p); await until(()=>p.rejected.length===3);
  assert.equal(p.rejected[2]!.reason,"cooldown");
  assert.equal(rt.growth.mp,40-skillMpCost(ROOTS.id,3));
  room.advance(3950);
  assert.equal(rt.state.rootShield,8);
  room.advance(100);
  assert.equal(rt.state.rootShield,0);
  room.advance(6000);
  await bindRoots(room,p);
  assert.equal(rt.state.rootShield,8);
  rt.state.hp=0; room["onPlayerKilled"](rt);
  assert.equal(rt.state.rootShield+rt.state.rootShieldUntil+rt.state.rootsReadyAt,0);
});

test("Roots holds only four closest valid targets, ignores bosses and walls and releases chase",async()=>{
  const sight={width:FIRST_MAP.width,height:FIRST_MAP.height,circles:[],rects:[{x0:920,x1:940,y0:760,y1:840}]};
  const {room,p}=await field([at(900),at(1070),at(1220),at(1160),{x:1000,y:640},{x:1000,y:990},at(1100)],sight);
  const boss=room.monster("slime-2")!;
  Object.assign(boss,{def:{...boss.def,boss:true}});
  await p.give(rootPlan);
  const chasing=room.monster("slime-7")!;
  chasing.taunt(p.sessionId,room["now"]+4000);
  await bindRoots(room,p);
  const ends=room["now"]+ROOT_GUARD.holdMs;
  for(let i=1;i<=7;i++){
    const m=room.monster("slime-"+i)!;
    assert.equal(m.state.rootUntil,i>=4?ends:0,"slime-"+i);
    assert.equal(m.state.hp,m.state.maxHp);
    assert.equal(m.state.stunUntil,0);
  }
  room.monster("slime-4")!.die(room["now"]);
  assert.equal(room.monster("slime-4")!.state.rootUntil,0);
  room.advance(1450);
  assert.equal(chasing.state.x,1100);
  assert.equal(chasing.state.mode,"idle");
  room.advance(200);
  assert.ok(chasing.state.x<1100);
  assert.equal(chasing.state.rootUntil,0);
  assert.equal(chasing.state.mode,"chase");
});

test("Roots includes exactly the radius, keeps a queued arrow and does not consume a seed",async()=>{
  const {room,p}=await field([at(1220),at(1221)]);
  await p.give(rootPlan);
  await plant(room,p);
  room.advance(100);
  await bindRoots(room,p);
  assert.ok(room.monster("slime-1")!.state.rootUntil>0);
  assert.equal(room.monster("slime-2")!.state.rootUntil,0);
  room.advance(600);
  const rt=room["runtimes"].get(p.sessionId)!;
  assert.equal(rt.dewShots,1);
  assert.ok(rt.seeds.has("slime-1"));
  assert.equal(room.monster("slime-1")!.state.x,1220);
});

for(const [rank,shield] of [[1,4],[2,6],[3,8]] as const){
  test(`Roots rank ${rank} permits nearby attacks, absorbs only ${shield} and passes overflow to HP`,async()=>{
    const {room,p}=await field([at(1045)]);
    const rt=room["runtimes"].get(p.sessionId)!;
    await p.give({...rootPlan,[ROOTS.id]:rank});
    const mob=room.monster("slime-1")!;
    mob.taunt(p.sessionId,room["now"]+5000);
    room.advance(50);
    assert.equal(mob.state.mode,"windup");
    await bindRoots(room,p);
    assert.equal(rt.state.rootShield,shield);
    room.advance(550);
    await until(()=>p.hits.some(h=>h.absorbed));
    assert.equal(p.hits[0]!.absorbed,Math.min(shield,6));
    assert.equal(rt.state.rootShield,Math.max(0,shield-6));
    assert.equal(rt.state.hp,100-Math.max(0,6-shield));
    assert.ok(mob.state.rootUntil>room["now"]);
    room.advance(1500);
    await until(()=>p.hits.length>=2);
    assert.equal(rt.state.rootShield,0);
    assert.equal(rt.state.hp,100-12+shield);
  });
}

test("Sight is a passive gated by any starter 5, saves only ranks, never spends stat points",async()=>{
  const {room,p}=await field([]);
  const start=p.growths[0]!;
  assert.equal((await p.learn({[SIGHT.id]:1})).reason,"needs-prerequisite");
  assert.equal((await p.learn({[SIGHT.id]:6})).reason,"over-cap");
  const warrior=await join(room,false);
  assert.equal((await warrior.learn({[SIGHT.id]:1})).reason,"unknown-skill");
  for (const main of [VOLLEY,BRAND,SEED]) {
    const archer=main===VOLLEY ? p : await join(room);
    const id=newRequestId(), plan={[SIGHT.id]:5,[main.id]:5};
    assert.equal((await archer.learn({...plan,[main.id]:4})).reason,"needs-prerequisite");
    const result=await archer.learn(plan,id);
    assert.equal(result.spent,9);
    assert.equal(result.growth.stats.dex,start.stats.dex+5);
    assert.equal(result.growth.statPoints,start.statPoints);
    assert.deepEqual(result.growth.statsAdded,start.statsAdded);
    assert.equal(result.growth.skillPoints,start.skillPoints-9);
    assert.equal(result.growth.mp,start.mp);
    const repeat=await archer.learn(plan,id);
    assert.equal(repeat.repeated,true);
    assert.equal(repeat.growth.stats.dex,start.stats.dex+5);
    const rt=room["runtimes"].get(archer.sessionId)!;
    const fresh=ninePoints(new GrowthSeat(await services.save.loadGrowth(rt.playerId),rt.state.level));
    assert.equal(fresh.snapshot(rt.state.level).stats.dex,start.stats.dex);
    fresh.archerTrial=true;
    assert.equal(fresh.sightRank,5);
    assert.equal(fresh.snapshot(rt.state.level).stats.dex,start.stats.dex+5);
    assert.equal(fresh.snapshot(rt.state.level).stats.dex,start.stats.dex+5);
  }
  await sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:SIGHT.id,requestId:newRequestId(),targetId:"slime-1",aimX:0,aimY:0});
  await until(()=>p.rejected.length>0);
  assert.equal(p.rejected[0]!.reason,"unknown-skill");
});

test("Sight extends Seed at 520 with unchanged damage and no Wing movement bonus",async()=>{
  const {room,p}=await field([at(1520),at(474)]);
  const me=room.state.players.get(p.sessionId)!;
  await p.give({[VOLLEY.id]:5});
  assert.equal(archerRange(me,room["now"]),500);
  await plant(room,p);
  await until(()=>p.rejected.length===1);
  assert.equal(p.rejected[0]!.reason,"mage-no-target");
  for(let rank=1;rank<=5;rank++){
    const r=await p.learn({[SIGHT.id]:rank});
    assert.equal(r.growth.stats.dex,p.growths[0]!.stats.dex+rank);
    assert.equal(me.sightRank,rank);
    assert.equal(archerRange(me,room["now"]),500+5*rank);
    assert.equal(wingFactor(me,room["now"]),1);
  }
  await plant(room,p,newRequestId(),"slime-2");
  await until(()=>p.rejected.length===2);
  assert.equal(p.rejected[1]!.reason,"mage-no-target");
  await plant(room,p);
  room.advance(900);
  await until(()=>p.hits.length>=1);
  assert.deepEqual(p.hits.map(h=>h.targetId),["slime-1"]);
  assert.ok(p.hits[0]!.seed?.until);
  assert.equal(p.hits[0]!.damage,15);
});

test("Sight + Wing range is additive and does not change Wing speed or Pierce width",async()=>{
  const {room,p}=await field([at(1540),at(1819),at(1830),{x:1390,y:1010}]);
  const me=room.state.players.get(p.sessionId)!;
  await p.give({...wingRanks,[WING.id]:1,[SIGHT.id]:5});
  await castWing(room,p);
  assert.equal(archerRange(me,room["now"]),540); // 5% + 3%
  assert.equal(wingFactor(me,room["now"]),1.03);
  await shoot(room,p);
  room.advance(1050);
  await until(()=>p.hits.length>=2);
  assert.equal(p.bolts[0]!.pierce!.length,Math.round(760*1.08));
  assert.deepEqual(p.hits.map(h=>h.targetId),["slime-1","slime-2"]);
  assert.equal(archerRange(me,me.wingUntil),525);
});

test("Sight basic lock accepts the exact new boundary, separately from stat allocation",async()=>{
  const {room,p}=await field([at(1525)]);
  const fire=()=>sendAndWait(room,p,C2S.attack,{kind:"basic",requestId:newRequestId(),targetId:"slime-1",aimX:0,aimY:0});
  await p.give({[BRAND.id]:5,[SIGHT.id]:4});
  await fire();
  await until(()=>p.rejected.length===1);
  assert.equal(p.rejected[0]!.reason,"mage-no-target");
  await p.give({[SIGHT.id]:5});
  await sendAndWait(room,p,C2S.allocateStats,{requestId:newRequestId(),add:{dex:1}});
  await until(()=>p.growths.some(g=>g.statsAdded.dex===1));
  const g=p.growths.at(-1)!;
  assert.equal(g.stats.dex,p.growths[0]!.stats.dex+6);
  assert.equal(g.statPoints,p.growths[0]!.statPoints-1);
  await fire();
  room.advance(900);
  await until(()=>p.hits.length>0);
  assert.equal(p.hits[0]!.damage,ARCHER_BASIC.beats[0].damage);
  assert.equal(p.bolts[0]!.projectile,"arrow");
});

const markBuild = { [VOLLEY.id]:5,[SIGHT.id]:5,[MARK.id]:1 };
test("Mark accepts any one main skill at 5 (G5.111), requires Sight 5 and rejects passive casts",async()=>{
  const {room,p}=await field([at(1230)]);
  assert.equal((await p.learn({...markBuild,[SIGHT.id]:4})).reason,"needs-prerequisite");
  assert.equal((await p.learn({...markBuild,[VOLLEY.id]:4})).reason,"needs-prerequisite");
  assert.equal((await p.learn({[SEED.id]:4,[SIGHT.id]:5,[MARK.id]:1})).reason,"needs-prerequisite");
  const id=newRequestId();
  const first=await p.learn(markBuild,id);
  assert.equal(first.spent,10);
  assert.equal((await p.learn(markBuild,id)).repeated,true);
  assert.equal((await p.learn({[MARK.id]:6})).reason,"over-cap");
  assert.equal((await p.learn({[VOLLEY.id]:9})).spent,4); // (G5.108) เหลือ 1 แต้ม
  assert.equal((await p.learn({[MARK.id]:3})).reason,"not-enough-points");
  const other=await join(room);
  assert.equal((await other.learn({[SEED.id]:5,[SIGHT.id]:5,[MARK.id]:2})).spent,11);
  await sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:MARK.id,requestId:newRequestId(),targetId:"slime-1",aimX:0,aimY:0});
  await until(()=>p.rejected.length===1);
  assert.equal(p.rejected[0]!.reason,"unknown-skill");
});

test("Mark awards once per volley or splash, never to collateral, then repeats from one",async()=>{
  const {room,p}=await field([at(1260),at(1280)]);
  const other=await join(room);
  const me=room.state.players.get(p.sessionId)!;
  for(const id of ["slime-1","slime-2"]) room.monster(id)!.state.hp=500;
  await p.give({...markBuild,[MARK.id]:2});
  for(let i=0;i<5;i++){
    if(i===0 || i===3) await fireVolley(room,p); else await plant(room,p);
    room.advance(900);
    await until(()=>p.hits.filter(h=>h.huntMark).length>=i+1);
    assert.equal(me.markCount,(i+1)%4);
  }
  const marks=p.hits.filter(h=>h.huntMark);
  assert.deepEqual(marks.map(h=>h.huntMark!.count),[1,2,3,4,1]);
  assert.deepEqual(marks.map(h=>h.huntMark!.bonusPct),[0,0,0,40,0]);
  assert.ok(marks.every(h=>h.targetId==="slime-1" && h.huntMark!.casterId===p.sessionId));
  assert.equal(marks[3]!.damage,marks[0]!.damage+7); // 17 × 40%
  assert.equal(room.state.players.get(other.sessionId)!.markCount,0);
  await until(()=>other.hits.length===p.hits.length);
  assert.deepEqual(other.hits,p.hits);
});

test("Mark changes lock, ignores basic, clears on a miss, cancellation and death",async()=>{
  const {room,p}=await field([at(1220),at(780)]);
  const me=room.state.players.get(p.sessionId)!;
  await p.give(markBuild);
  const seed=async(target="slime-1")=>{
    await plant(room,p,newRequestId(),target);
    room.advance(800);
  };
  await seed();
  await sendAndWait(room,p,C2S.attack,{kind:"basic",requestId:newRequestId(),targetId:"slime-1",aimX:0,aimY:0});
  room.advance(850);
  assert.equal(me.markCount,1);
  await seed("slime-2");
  assert.equal(me.markCount,1);
  assert.equal(me.markTargetId,"slime-2");
  const m=room.monster("slime-2")!;
  await plant(room,p,newRequestId(),"slime-2");
  m.state.x=80;
  room.advance(800);
  assert.equal(me.markCount,0);
  await seed();
  await sendAndWait(room,p,C2S.mageCancel,{});
  assert.equal(me.markCount,0);
  await seed();
  assert.equal(me.markCount,1);
  await p.give({[MARK.id]:2});
  assert.equal(me.markCount,0);
  await seed();
  room.monster("slime-1")!.state.hp=1;
  await seed();
  assert.equal(me.markCount,0);
  assert.equal(me.markTargetId,"");
});

test("Mark counts all three Rain waves once and adds only to the first primary hit",async()=>{
  const {room,p}=await field([at(1240),at(1300)]);
  const me=room.state.players.get(p.sessionId)!;
  await p.give({...markBuild,[RAIN.id]:1});
  for(let i=0;i<3;i++) { await plant(room,p); room.advance(800); }
  await rainShot(room,p); room.advance(1800);
  await until(()=>p.hits.length>=12);
  const rain=p.hits.slice(6);
  assert.equal(rain.filter(h=>h.huntMark).length,1);
  const proc=rain.find(h=>h.huntMark)!;
  assert.equal(proc.huntMark!.count,4);
  assert.equal(proc.damage,rainDamage(1,0,17)+3);
  assert.equal(proc.targetId,"slime-1");
  assert.equal(me.markCount,0);
});

test("Mark follows the locked monster through a nearer Pierce contact and ignores a late unlocked shot",async()=>{
  const {room,p}=await field([at(1250),at(1410)]);
  const me=room.state.players.get(p.sessionId)!;
  await p.give({...markBuild,[PIERCE.id]:1});
  const seed=()=>plant(room,p,newRequestId(),"slime-2");
  await seed(); room.advance(350);
  await sendAndWait(room,p,C2S.mageCancel,{});
  room.advance(450);
  await until(()=>p.hits.length>0);
  assert.equal(p.hits[0]!.huntMark,undefined);
  assert.equal(me.markCount,0);
  for(let i=0;i<3;i++) { await seed(); room.advance(800); }
  assert.equal(me.markCount,3);
  await shoot(room,p,"slime-2"); room.advance(1000);
  await until(()=>p.hits.some(h=>h.huntMark?.count===4));
  const proc=p.hits.find(h=>h.huntMark?.count===4)!;
  assert.equal(proc.targetId,"slime-2");
  assert.equal(proc.huntMark!.bonusPct,20);
  assert.ok(p.hits.some(h=>h.actionId===proc.actionId && h.targetId==="slime-1" && !h.huntMark));
  assert.equal(me.markCount,0);
});

test("Mark does not carry three sets over a respawn or an ally's kill",async()=>{
  const {room,p}=await field([at(1320)]);
  const ally=await join(room),me=room.state.players.get(p.sessionId)!;
  await p.give(markBuild);
  for(let i=0;i<3;i++) { await plant(room,p); room.advance(750); }
  assert.equal(me.markCount,3);
  const mob=room.monster("slime-1")!;
  mob.spawnSeq++;
  await plant(room,p); room.advance(750);
  assert.equal(me.markCount,1);
  mob.state.hp=1;
  await plant(room,ally); room.advance(750);
  assert.equal(me.markCount,0);
  assert.equal(me.markTargetId,"");
});

const pulseBuild = {[BRAND.id]:5,[RAIN.id]:5,[EMBER.id]:5,[PULSE.id]:1};
async function pulsePack() {
  const pack = await field([1260,1280,1300,1320].map(at));
  for (let i=1; i<=4; i++) {
    const m = pack.room.monster("slime-"+i)!;
    m.state.hp=1000;
    m.stun(pack.room["now"]+25000);
  }
  return {...pack,rt:pack.room["runtimes"].get(pack.p.sessionId)!};
}

test("Hunter Pulse checks both gates, saves ranks only and rejects manual casts",async()=>{
  const {room,p,rt}=await pulsePack();
  assert.equal((await p.learn({...pulseBuild,[RAIN.id]:4})).reason,"needs-prerequisite");
  assert.equal((await p.learn({...pulseBuild,[EMBER.id]:4})).reason,"needs-prerequisite");
  assert.equal((await p.learn({[PULSE.id]:6})).reason,"over-cap");
  const id=newRequestId();
  // (G5.111) a mixed path costs 19 points = Job 13; all nine pairs are checked in client archer-skills.test.ts
  assert.equal((await p.learn(pulseBuild,id)).spent,15);
  assert.equal((await p.learn(pulseBuild,id)).repeated,true);
  const seat=ninePoints(new GrowthSeat(await services.save.loadGrowth(rt.playerId),rt.state.level));
  seat.archerTrial=true;
  assert.equal(seat.snapshot(rt.state.level).skillRanks[PULSE.id],1);
  const before=rt.growth.mp;
  await sendAndWait(room,p,C2S.attack,{kind:"skill",skillId:PULSE.id,requestId:newRequestId(),targetId:"slime-1",aimX:0,aimY:0});
  await until(()=>p.rejected.length===1);
  assert.equal(p.rejected[0]!.reason,"unknown-skill");
  assert.equal(rt.growth.mp,before);
  assert.equal(rt.pulse,undefined);
});

test("Hunter Pulse counts one set per Rain, ignores duplicates, partial packs and starter splash, pays on the fourth",async()=>{
  const {room,p,rt}=await pulsePack();
  const viewer=await join(room);
  await p.give(pulseBuild);
  await plant(room,p); room.advance(750);
  await until(()=>p.hits.length>=3);
  assert.ok(!p.hits.some(h=>h.hunterPulse));
  const id=newRequestId();
  await rainShot(room,p,id); await rainShot(room,p,id);
  room.advance(1650);
  assert.equal(rt.pulse?.count,1);
  for(const i of [3,4]) room.monster("slime-"+i)!.state.y+=300;
  await rainShot(room,p); room.advance(1650);
  assert.equal(rt.pulse?.count,1);
  for(const i of [3,4]) room.monster("slime-"+i)!.state.y-=300;
  for(let i=0;i<3;i++){ await rainShot(room,p); room.advance(1650); }
  await until(()=>viewer.hits.some(h=>h.hunterPulse?.mp===1));
  const events=viewer.hits.filter(h=>h.hunterPulse);
  assert.equal(new Set(events.map(h=>h.actionId)).size,4);
  assert.deepEqual(events.map(h=>h.hunterPulse),[1,2,3,4].map(count=>({
    casterId:p.sessionId,count,every:4,mp:count===4?1:0,
  })));
  assert.equal(rt.pulse?.count,0);
  assert.equal(room["runtimes"].get(viewer.sessionId)!.pulse,undefined);
});

test("Hunter Pulse can alternate Thorns and Pierce, pays once and reports a full mana pool honestly",async()=>{
  const {room,p,rt}=await pulsePack();
  await p.give({[SEED.id]:5,[DEW.id]:5,[THORNS.id]:5,[PULSE.id]:3}); // rank 3 pays on the third
  // Exercise a mixed late build independently of the current Job cap.
  rt.growth.record.skillsLearned[PIERCE.id]=1;
  await bloom(room,p); room.advance(1300);
  await shoot(room,p); room.advance(1300);
  assert.equal(rt.pulse?.count,2);
  await bloom(room,p); rt.growth.mp=rt.growth.maxMp; room.advance(1300);
  await until(()=>p.hits.some(h=>h.hunterPulse?.count===3));
  assert.equal(rt.growth.mp,rt.growth.maxMp);
  assert.deepEqual(p.hits.flatMap(h=>h.hunterPulse?[h.hunterPulse.mp]:[]),[0,0,0]);
  assert.equal(rt.dewShots,2);
  assert.equal(rt.pulse?.count,0);
});

test("Hunter Pulse ignores death blasts and clears on gear change and death",async()=>{
  const {room,p,rt}=await pulsePack();
  await p.give({...pulseBuild,[BURST.id]:1});
  rt.state.burstUntil=room["now"]+4000;
  rt.state.burstRank=1;
  room.monster("slime-1")!.state.hp=1;
  // Only two within the rain. The other two are hit by a secondary blast.
  for(const i of [3,4]) room.monster("slime-"+i)!.state.y+=187;
  await rainShot(room,p); room.advance(1650);
  await until(()=>p.hits.some(h=>h.burstHit));
  assert.equal(rt.pulse?.count,0);
  for(const i of [3,4]) room.monster("slime-"+i)!.state.y-=187;
  await rainShot(room,p,newRequestId(),"slime-2"); room.advance(1650);
  assert.equal(rt.pulse?.count,1);
  await rainShot(room,p,newRequestId(),"slime-2"); room.advance(400);
  rt.state.gear.set("left-hand","other-bow");
  room.advance(1300);
  assert.equal(rt.pulse,undefined);
  rt.state.gear.delete("left-hand");
  await rainShot(room,p,newRequestId(),"slime-2"); room.advance(1650);
  assert.equal(room["runtimes"].get(p.sessionId)!.pulse?.count,1);
  rt.state.hp=0; room["onPlayerKilled"](rt);
  assert.equal(rt.pulse,undefined);
});


test("G7.101 balanced Rain keeps the live normal-arrow reference after equipment integration",async()=>{
  const balance=await import("../../src/growth/combat-stats.ts");
  const priorClass=balance.classTrialOn();
  const priorGear=balance.setGearEffects(true);
  balance.setClassTrial(true);
  try {
    const {room,p}=await field([at(1340)]);
    room.monster("slime-1")!.state.hp=10000;
    await p.give({...fireRanks,[RAIN.id]:5});
    await sendAndWait(room,p,C2S.attack,{kind:"basic",requestId:newRequestId(),targetId:"slime-1",aimX:0,aimY:0});
    room.advance(900);
    await until(()=>p.hits.length===1);
    const arrow=p.hits[0]!.damage;
    assert.ok(arrow>ARCHER_BASIC.beats[0].damage);
    room.advance(800);
    await rainShot(room,p);
    room.advance(1700);
    await until(()=>p.hits.length===4);
    // (G4.26) Archer skills count a normal arrow as 20/17 of its damage. The normal arrow itself did not change.
    const reference=Math.round(arrow*20/17);
    assert.deepEqual(p.hits.slice(1).map(h=>h.damage),[0,1,2].map(i=>rainDamage(5,i,reference)));
  } finally { balance.setClassTrial(priorClass); balance.setGearEffects(priorGear); }
});
