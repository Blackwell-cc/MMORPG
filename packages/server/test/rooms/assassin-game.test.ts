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
