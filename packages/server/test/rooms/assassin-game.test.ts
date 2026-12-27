import { DAGGERS as D, TRIAL_POINTS } from "@upclass/shared/data/assassin.ts";
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S } from "@upclass/shared";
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

async function setup(slimes = [{ x: 1048, y: 800 }]) {
  setPlaytest(true);
  const { room } = await makeRoom(server, {
    spawn: { x: 1000, y: 800 }, slimes, monsterBreak: true,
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
  target.x = 1200;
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

async function trained(slimes?:{x:number;y:number}[]) {
  const game=await setup(slimes);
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
test("only the farthest blade contacts the exact outside edge",async()=>{
  const {room,target,assassin,attack}=await setup();
  room.monster('slime-1')!.update=()=>{}; // keep the contact boundary stationary after aggro
  target.x=1000+79+room.monster("slime-1")!.def.bodyRadius;
  await attack();room.advance(810);
  await until(()=>contacts(assassin).length>0);
  assert.deepEqual(contacts(assassin).map(h=>h.hitIndex),[1]);
  target.x+=1;
  const hp=target.hp;
  await attack();room.advance(810);
  assert.equal(target.hp,hp);
});
test("full plan, spin 3 beats around the caster with one shared cap, step and storm",async()=>{
  const {room,assassin,cast}=await trained(Array.from({length:6},(_,i)=>({x:1000+75*Math.cos(i*Math.PI/3),y:800+75*Math.sin(i*Math.PI/3)})));
  await cast(D.spin.id,800);
  await until(()=>contacts(assassin).length>=15);
  assert.equal(new Set(contacts(assassin).map(h=>h.targetId)).size,5);
  assert.equal(contacts(assassin).length,15);
  await cast(D.step.id,560);
  const p=room.state.players.get(assassin.sessionId)!;
  assert.equal(p.stepRank,5);
  await cast(D.storm.id,1300);
  await until(()=>contacts(assassin).length>=51);
  assert.equal(contacts(assassin).length,51);
});
test("venom spreads, refresh replaces previous ticks, maze has three waves",async()=>{
  const {room,assassin,cast}=await trained([{x:1050,y:800},{x:930,y:800}]);
  await cast(D.venom.id,650);
  await cast(D.mist.id,3450);
  await until(()=>contacts(assassin).length>=9);
  assert.equal(contacts(assassin).filter(h=>h.knife?.poison).length,3);
  assert.equal(contacts(assassin).filter(h=>h.hitIndex>=10).length,6);
  await cast(D.maze.id,1300);
  await until(()=>contacts(assassin).length>=15);
  assert.equal(contacts(assassin).length,15);
});
test("lunge reaches the marked victim, cross consumes once, night cuts four times",async()=>{
  const {room,assassin,cast}=await trained([{x:1190,y:800}]);
  await cast(D.lunge.id,710);
  assert.ok(room.state.players.get(assassin.sessionId)!.x>1100);
  await cast(D.cross.id,750);
  await cast(D.night.id,1250);
  await until(()=>contacts(assassin).length>=7);
  assert.ok(contacts(assassin)[0]?.knife?.mark);
  assert.equal(contacts(assassin).filter(h=>h.knife?.consume).length,1);
  assert.equal(contacts(assassin).length,7);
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
