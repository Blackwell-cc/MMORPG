import { paths as advancedPaths, assassinIIPlayable } from "@upclass/shared/data/assassin-ii.ts";
import { KNIFE_BASIC_REACH } from "@upclass/shared/data/assassin.ts";
import { DAGGERS as D, TRIAL_POINTS } from "@upclass/shared/data/assassin.ts";
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type MageBoltEvent } from "@upclass/shared";
import { createServer } from "../../src/app.ts";
import { setPlaytest } from "../../src/playtest.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { playtestIdentity } from "../../src/rooms/mage.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, watch, newRequestId, sendAndWait, until } from "./helpers.ts";

let server: ColyseusTestServer;
before(async () => { server = await bootFreePort(createServer()); });
afterEach(async () => {
  setPlaytest(false);
  resetFieldRoomConfig();
  await server.cleanup();
});
after(async () => { await server.shutdown(); });

async function setup(slimes = [{ x: 1048, y: 800 }], wall?:{x0:number;y0:number;x1:number;y1:number}) {
  setPlaytest(true);
  const { room } = await makeRoom(server, {
    spawn: { x: 1000, y: 800 }, slimes, monsterBreak: true,
    ...(wall?{collision:{width:4000,height:3000,circles:[],rects:[wall]}}:{}),
  });
  const playerKey = newRequestId("shared");
  async function join(job: string) {
    const sdk = await server.sdk.joinById(room.roomId, { playerKey, name: job, [job+"Trial"]: true });
    const player = watch(sdk);
    await (sdk as any).waitForInitialState();
    return player;
  }
  const assassin = await join("assassin");
  const attack = () => sendAndWait(room, assassin, C2S.attack, {
    kind: "basic", requestId: newRequestId(), aimX: 1048, aimY: 800, targetId: "slime-1",
  });
  return { room, assassin, join, attack, target: room.monster("slime-1")!.state };
}

test("Assassin cannot be enabled by a join flag outside local playtest", () => {
  setPlaytest(false);
  const key = newRequestId();
  assert.deepEqual(playtestIdentity(key, { assassinTrial: true }), playtestIdentity(key, {}));
});

test("four distinct characters in the same room see the same three contacts", async () => {
  const { room, assassin, join, attack, target } = await setup();
  const warrior = await join("warrior"), mage = await join("mage"), archer = await join("archer");
  assert.equal(room.state.players.size, 4);
  assert.ok(room.state.players.get(assassin.sessionId)?.assassinTrial);
  assert.ok(room.state.players.get(mage.sessionId)?.mageTrial);
  assert.ok(room.state.players.get(archer.sessionId)?.archerTrial);
  assert.equal(room.state.players.get(warrior.sessionId)?.assassinTrial, false);
  await attack();
  room.advance(790);
  const players = [assassin, warrior, mage, archer];
  await until(() => players.every(p => p.hits.filter(h => h.targetId === target.id).length >= 3));
  for (const p of players) {
    const a = p.actions.find(a => a.actorId === assassin.sessionId && a.moveId === "assassin.basic");
    assert.ok(a);
    assert.deepEqual(p.hits.filter(h => h.actionId === a.actionId).map(h => h.hitIndex), [0, 1, 2]);
    const cuts = p.hits.filter(h => h.actionId === a.actionId);
    assert.equal(cuts.at(-1)?.hpAfter, target.hp);
    assert.deepEqual(cuts, assassin.hits.filter(h => h.actionId === a.actionId));
  }
});

test("target leaving melee range after first cut takes no further hits", async () => {
  const { room, assassin, attack, target } = await setup();
  await attack();
  room.advance(240);
  await until(() => assassin.hits.length === 1);
  const hp = target.hp;
  target.x = 1300;
  room.advance(580);
  assert.equal(target.hp, hp);
});

test("Gust learns in the Assassin book, charges once and cuts at most three distinct enemies twice", async () => {
  const { room, assassin, join, target } = await setup([
    {x:1048,y:800}, {x:1050,y:840}, {x:1050,y:760}, {x:1090,y:800}, {x:959,y:800}, {x:1150,y:800},
  ]);
  const cast = (player = assassin, skillId = "assassin.gust") => sendAndWait(room, player, C2S.attack,
    { kind:"skill", requestId:newRequestId(), skillId, aimX:1048, aimY:800 });
  await cast();
  await until(() => assassin.rejected.length === 1);
  assert.equal(assassin.rejected[0]?.reason,"not-learned");
  const warrior = await join("warrior");
  await cast(warrior);
  await until(() => warrior.rejected.length > 0);
  await cast(assassin, "warrior.skill1");
  await until(() => assassin.rejected.length === 2);
  assert.equal(assassin.rejected[1]?.reason,"unknown-skill");
  await sendAndWait(room, assassin, C2S.learnSkills, {requestId:newRequestId(),ranks:{"assassin.gust":1}});
  await until(() => assassin.growths.at(-1)?.skillRanks["assassin.gust"] === 1,"learn gust");
  const g=assassin.growths.at(-1)!;
  assert.equal(g.skillTree,"assassin");
  await cast();
  room.advance(120);
  assert.equal(assassin.hits.length,0);
  room.advance(100);
  await until(() => assassin.hits.length === 3,"first cut");
  assert.deepEqual(assassin.hits.map(h=>h.targetId).sort(),["slime-1","slime-2","slime-3"]);
  assert.equal(assassin.growths.at(-1)?.mp,g.mp-6);
  target.x = 1400;
  room.advance(500);
  await until(() => assassin.hits.length === 5,"return cut");
  assert.deepEqual(assassin.hits.filter(h=>h.hitIndex===1).map(h=>h.targetId).sort(),["slime-2","slime-3"]);
  await cast();
  await until(()=>assassin.rejected.length===3);
  assert.equal(assassin.rejected[2]?.reason,"cooldown");
  room.advance(1300);
  await cast();
  room.advance(620);
  await until(()=>assassin.actions.filter(a=>a.moveId==="assassin.gust").length===2);
});

function contacts(player:ReturnType<typeof watch>) {
  return player.hits.filter(h=>h.targetKind==="monster");
}

async function trained(slimes?:{x:number;y:number}[],wall?:Parameters<typeof setup>[1]) {
  const game=await setup(slimes,wall);
  const {room,assassin}=game;
  await until(()=>assassin.growths.length>0,'initial stats');
  const before=assassin.growths.at(-1);
  const ranks=Object.fromEntries(Object.values(D).map(s=>[s.id,s.maxRank]));
  await sendAndWait(room,assassin,C2S.learnSkills,{requestId:newRequestId(),ranks});
  await until(()=>assassin.growths.at(-1)?.skillRanks[D.spin.id]===10,"learn full tree");
  const g=assassin.growths.at(-1)!;
  assert.equal(Object.keys(g.skillRanks).length,15);
  assert.equal(g.skillPoints,0);
  assert.equal(TRIAL_POINTS,105);
  assert.ok(before?.combat && g.combat);
  assert.equal(g.stats.agi,before.stats.agi+5);
  assert.equal(g.combat.critPct,before.combat.critPct+6);
  for(const [id,n] of Object.entries(ranks))assert.equal(g.skillRanks[id],n);
  async function cast(skillId:string,ms:number) {
    await sendAndWait(room,assassin,C2S.attack,{kind:"skill",requestId:newRequestId(),skillId,aimX:1100,aimY:800});
    room.advance(ms);
    await until(()=>assassin.actions.some(a=>a.moveId===skillId),skillId);
  }
  for(const m of room.state.monsters.values()) m.hp=m.maxHp=2000;
  return {...game,cast};
}
test("(G5.120) every basic cut reaches the same distance, and one step farther none does",async()=>{
  const {room,target,assassin,attack}=await setup();
  room.monster('slime-1')!.update=()=>{}; // keep the contact boundary stationary after aggro
  assert.ok(KNIFE_BASIC_REACH>=130 && KNIFE_BASIC_REACH<165,"ไกลกว่าเดิม แต่สั้นกว่าดาบ");
  target.x=1000+KNIFE_BASIC_REACH+room.monster("slime-1")!.def.bodyRadius;
  await attack();room.advance(810);
  await until(()=>contacts(assassin).length>=3);
  assert.deepEqual(contacts(assassin).map(h=>h.hitIndex),[0,1,2]);
  target.x+=1;
  const hp=target.hp;
  await attack();room.advance(810);
  assert.equal(target.hp,hp);
});
test("full plan, spin 2 beats around the caster with one shared cap, step and storm",async()=>{
  const {room,assassin,cast}=await trained(Array.from({length:6},(_,i)=>({x:1000+75*Math.cos(i*Math.PI/3),y:800+75*Math.sin(i*Math.PI/3)})));
  await cast(D.spin.id,800);
  await until(()=>contacts(assassin).length>=10);
  assert.equal(new Set(contacts(assassin).map(h=>h.targetId)).size,5);
  assert.equal(contacts(assassin).length,10);
  await cast(D.step.id,560);
  const p=room.state.players.get(assassin.sessionId)!;
  assert.equal(p.stepRank,5);
  await cast(D.storm.id,1300);
  await until(()=>contacts(assassin).length>=46);
  assert.equal(contacts(assassin).length,46);
});
test("gust pierces along each traveling edge once, and stops at the wall",async()=>{
  const {room,assassin,cast}=await trained([55,195,265,303].map(dx=>({x:1000+dx,y:800})),{x0:1290,x1:1296,y0:720,y1:880});
  for(const m of room.state.monsters.values())room.monster(m.id)!.update=()=>{};
  const shots:MageBoltEvent[]=[];
  assassin.sdk.onMessage(S2C.mageBolt,e=>shots.push(e));
  await cast(D.gust.id,215);
  await until(()=>contacts(assassin).length>=1);
  assert.deepEqual(contacts(assassin).map(h=>h.targetId),["slime-1"]);
  room.advance(540);
  await until(()=>contacts(assassin).length>=6);
  assert.equal(shots.length,2);
  assert.ok(shots.every(s=>s.knifeFlight?.kind==="gust" && s.knifeFlight.x<1290));
  for(const i of [0,1])assert.deepEqual(contacts(assassin).filter(h=>h.hitIndex===i).map(h=>h.targetId),["slime-1","slime-2","slime-3"]);
});

test("poison flask lands at cursor, checks late entries, stops ground hits on exit and expires",async()=>{
  const {room,assassin,target,cast}=await trained([{x:1100,y:800},{x:1350,y:800}]);
  for(const m of room.state.monsters.values())room.monster(m.id)!.update=()=>{};
  const shots:MageBoltEvent[]=[];
  assassin.sdk.onMessage(S2C.mageBolt,e=>shots.push(e));
  await cast(D.mist.id,350);
  assert.equal(target.hp,2000);
  room.advance(300);
  await until(()=>contacts(assassin).length>=1);
  assert.equal(shots[0]?.knifeFlight?.x,1100);
  assert.equal(shots[0]?.knifeFlight?.kind,"mist");
  assert.ok(contacts(assassin)[0]?.knife?.poison);
  room.state.players.get(assassin.sessionId)!.x=1430;
  const entrant=room.monster("slime-2")!.state;
  target.x=970; entrant.x=1150;
  room.advance(200);
  await until(()=>contacts(assassin).length>=2);
  assert.ok(contacts(assassin)[1]?.knife?.poison);
  room.advance(4900);
  await until(()=>contacts(assassin).length>=11);
  const indexes=(id:string)=>contacts(assassin).filter(h=>h.targetId===id).map(h=>h.hitIndex).sort((a,b)=>a-b);
  assert.deepEqual(indexes(target.id),[0,11,12,13]);
  assert.deepEqual(indexes(entrant.id),[0,1,2,3,11,12,13]);
});

test("venom sweeps horizontally and five ranged blades poison only the locked spawn",async()=>{
  const {room,assassin,cast,target}=await trained([{x:1050,y:800},{x:1010,y:925}]);
  for(const m of room.state.monsters.values())room.monster(m.id)!.update=()=>{};
  const shots:MageBoltEvent[]=[];
  assassin.sdk.onMessage(S2C.mageBolt,e=>shots.push(e));
  await cast(D.venom.id,700);
  await until(()=>contacts(assassin).length>=2);
  assert.ok(contacts(assassin).every(h=>h.knife?.poison));
  target.x=1320;
  await sendAndWait(room,assassin,C2S.attack,{kind:"skill",requestId:newRequestId(),skillId:D.maze.id,targetId:target.id,aimX:1100,aimY:800});
  room.advance(4200);
  await until(()=>shots.length===5 && contacts(assassin).length>=13);
  assert.ok(shots.every(s=>s.knifeFlight?.kind==="maze" && s.targetId===target.id));
  const hits=contacts(assassin).filter(h=>h.actionId===shots[0]!.actionId);
  assert.ok(hits.every(h=>h.targetId===target.id));
  assert.deepEqual(hits.map(h=>h.hitIndex),[0,1,2,3,4,11,12,13]);
  assert.ok(hits.slice(0,5).every(h=>h.knife?.poison));
});

test("locked flask lands on the monster, stays put and never ticks through a wall",async()=>{
  const {room,assassin,target}=await trained([{x:1260,y:800},{x:1340,y:800}],{x0:1298,x1:1304,y0:700,y1:900});
  for(const m of room.state.monsters.values())room.monster(m.id)!.update=()=>{};
  const shots:MageBoltEvent[]=[];
  assassin.sdk.onMessage(S2C.mageBolt,e=>shots.push(e));
  await sendAndWait(room,assassin,C2S.attack,{kind:"skill",requestId:newRequestId(),skillId:D.mist.id,targetId:target.id,aimX:860,aimY:800});
  room.advance(700);
  await until(()=>contacts(assassin).length>=1);
  assert.equal(shots[0]?.knifeFlight?.x,1260);
  target.x=1110;
  room.advance(150);target.x=1260;
  const hp=target.hp;
  room.advance(500);
  assert.equal(target.hp,hp);
  room.advance(4500);
  await until(()=>contacts(assassin).length>=7);
  assert.deepEqual(contacts(assassin).map(h=>h.targetId),Array(7).fill(target.id));
});

test("no target spends no mana for throwing knives",async()=>{
  const {room,assassin}=await trained([{x:1400,y:800}]);
  const mp=assassin.growths.at(-1)!.mp;
  await sendAndWait(room,assassin,C2S.attack,{kind:"skill",requestId:newRequestId(),skillId:D.maze.id,aimX:1400,aimY:800});
  await until(()=>assassin.rejected.length>0);
  assert.equal(assassin.rejected[0]?.reason,"knife-no-target");
  assert.equal(assassin.growths.at(-1)!.mp,mp);
});
test("blink marks, cross consumes once, night cuts five times within 890 ms",async()=>{
  const {room,assassin,cast}=await trained([{x:1190,y:800}]);
  await cast(D.lunge.id,710);
  assert.ok(room.state.players.get(assassin.sessionId)!.x>1100);
  await cast(D.cross.id,750);
  await cast(D.night.id,890);
  await until(()=>contacts(assassin).length>=8);
  assert.ok(contacts(assassin)[0]?.knife?.mark);
  assert.equal(contacts(assassin).filter(h=>h.knife?.consume).length,1);
  assert.equal(contacts(assassin).length,8);
  assert.deepEqual(contacts(assassin).slice(-5).map(h=>h.hitIndex),[0,1,2,3,4]);
  assert.ok(contacts(assassin).find(h=>h.knife?.consume)?.knife?.breakAt);
});

test("breath refunds only once for simultaneous kills and rejects casting passives",async()=>{
  const {room,assassin,cast}=await trained([{x:1050,y:800},{x:950,y:800}]);
  for(const m of room.state.monsters.values())m.hp=1;
  await cast(D.spin.id,700);
  await until(()=>assassin.hits.filter(h=>h.killed).length===2);
  assert.deepEqual(assassin.hits.filter(h=>h.knife?.mp).map(h=>h.knife!.mp),[3]);
  await sendAndWait(room,assassin,C2S.attack,{kind:"skill",skillId:D.breath.id,requestId:newRequestId(),aimX:1040,aimY:800});
  await until(()=>assassin.rejected.length>0);
  assert.equal(assassin.rejected.at(-1)?.reason,"unknown-skill");
});

test("blink snaps behind a distant locked target, no path damage, two splash hits",async()=>{
  const {room,assassin,target}=await trained([{x:1380,y:800},{x:1180,y:800},{x:1365,y:850},{x:1370,y:745},{x:1340,y:747}]);
  for(const m of room.state.monsters.values())room.monster(m.id)!.update=()=>{};
  target.facing=Math.PI;
  const request={kind:"skill",skillId:D.lunge.id,targetId:target.id,requestId:newRequestId(),aimX:1380,aimY:800};
  await sendAndWait(room,assassin,C2S.attack,request);
  const p=room.state.players.get(assassin.sessionId)!;
  assert.equal(p.x,1432);
  assert.equal(p.y,800);
  assert.ok(Math.cos(p.facing)<-.99);
  room.advance(100);
  assert.equal(contacts(assassin).length,0);
  room.advance(450);
  await until(()=>contacts(assassin).length>=3);
  const a=assassin.actions.find(a=>a.moveId===D.lunge.id)!;
  assert.ok(a.path && a.path.fromAt===a.path.toAt);
  const hits=contacts(assassin);
  assert.equal(hits.length,3);
  assert.ok(hits[0]?.knife?.mark);
  assert.equal(hits.filter(h=>h.side).length,2);
  assert.ok(hits.every(h=>h.targetId!=="slime-2"));
});
test("an unreachable blink spends no mana or cooldown, and a lethal cross still breaks the mark",async()=>{
  const {room,assassin,target,cast}=await trained([{x:1381,y:800}]);
  const mp=assassin.growths.at(-1)!.mp;
  await sendAndWait(room,assassin,C2S.attack,{kind:"skill",skillId:D.lunge.id,requestId:newRequestId(),aimX:1381,aimY:800});
  await until(()=>assassin.rejected.length>0);
  assert.equal(assassin.rejected.at(-1)?.reason,"shadow-no-target");
  assert.equal(assassin.growths.at(-1)!.mp,mp);
  assert.equal(room.state.players.get(assassin.sessionId)!.x,1000);
  target.x=1240;target.facing=Math.PI/2;
  room.monster(target.id)!.update=()=>{};
  await cast(D.lunge.id,550);
  assert.equal(room.state.players.get(assassin.sessionId)!.y,748);
  target.hp=1;
  await cast(D.cross.id,700);
  await until(()=>contacts(assassin).some(h=>h.killed));
  assert.ok(contacts(assassin).at(-1)?.knife?.consume);
  assert.equal(contacts(assassin).at(-1)?.knife?.mp,3);
});

test("a wall covering the back rejects blink, a narrow obstacle permits a rear flank",async()=>{
  const {room,assassin,target}=await trained([{x:1300,y:800}],{x0:1326,y0:680,x1:1355,y1:920});
  target.facing=Math.PI;
  room.monster(target.id)!.update=()=>{};
  const blink=()=>sendAndWait(room,assassin,C2S.attack,{kind:"skill",skillId:D.lunge.id,requestId:newRequestId(),aimX:1300,aimY:800});
  await blink();
  await until(()=>assassin.rejected.length>0);
  assert.equal(assassin.rejected[0]?.reason,"shadow-no-target");
  const p=room.state.players.get(assassin.sessionId)!;
  assert.equal(p.x,1000);
  target.x=1280;
  await blink();
  await until(()=>assassin.actions.some(a=>a.moveId===D.lunge.id));
  assert.ok(p.x>target.x && p.x<=1310 && Math.abs(p.y-target.y)>30);
});
test("unmarked and expired crosses do not shatter",async()=>{
  const {room,assassin,cast,target}=await trained();
  room.monster(target.id)!.update=()=>{};
  target.facing=Math.PI;
  await cast(D.cross.id,800);
  await cast(D.lunge.id,4700);
  await cast(D.cross.id,700);
  await until(()=>contacts(assassin).length>=5);
  assert.equal(contacts(assassin).filter(h=>h.knife?.consume).length,0);
});

test("G5.223 both Assassin II paths and trial IDs stay locked",async()=>{
  const {room,assassin,target}=await setup();
  const rt=room["runtimes"].get(assassin.sessionId)!;
  assert.equal(assassinIIPlayable,false);
  const before=structuredClone(rt.growth.record.skillsLearned);
  const mp=rt.growth.mp, hp=target.hp;
  for(const path of ["gale","fang"] as const){
    assert.equal(advancedPaths[path].length,8);
    for(const skill of advancedPaths[path]){
      for(const skillId of [skill.id,path+"."+skill.index]){
        const n=assassin.rejected.length;
        await sendAndWait(room,assassin,C2S.attack,{kind:"skill",skillId,requestId:newRequestId(),aimX:1048,aimY:800,targetId:"slime-1"});
        await until(()=>assassin.rejected.length>n,skill.name);
        assert.equal(assassin.rejected.at(-1)!.reason,"not-learned");
        assert(!rt.skillReadyAt.has(skillId));
      }
    }
  }
  assert.equal(rt.growth.mp,mp);
  assert.equal(target.hp,hp);
  assert.deepEqual(rt.growth.record.skillsLearned,before);
});
