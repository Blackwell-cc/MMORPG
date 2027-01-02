import {
  readyPlan,
  ranksOfPlan,
  spellId,
  byId,
  castMs,
  recoveryMs,
  firstSlot,
  supports,
  cooldownMs,
  type Id,
} from "@upclass/shared/data/cleric-plan.ts";
import type { FieldRoom as LightMeadow } from "../../src/rooms/FieldRoom.ts";

import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { S2C, type PartyResult, type PartyInvitesEvent, C2S } from "@upclass/shared";
import { createServer } from "../../src/app.ts";
import { setPlaytest } from "../../src/playtest.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";

import { CLERIC_CLOCK, CLERIC_BASIC, LIGHT_EVENT, SOLAR, VERDICT, type LightFx } from "@upclass/shared/data/cleric.ts";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { jobUp, makeRoom, watch, newRequestId, sendAndWait, until } from "./helpers.ts";

import { createDurableServices } from "../../src/persistence/index.ts";
import { MANA_BY_RANK } from "@upclass/shared/data/mana-ranks.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { PARTY_BUFF_REACH } from "@upclass/shared/data/party.ts";
import { WING, wingFactor } from "@upclass/shared/data/archer.ts";
const services = createDurableServices(":memory:");
let server: ColyseusTestServer;
before(async () => {
  server = await bootFreePort(createServer(services));
});
afterEach(async () => {
  setPlaytest(false);
  delete process.env.UPCLASS_CLERIC_LIGHT;
  delete process.env.UPCLASS_CLERIC_FULL;
  resetFieldRoomConfig();
  await server.cleanup();
});
after(async () => {
  await server.shutdown();
  await services.save.close();
});

async function setup(slimes = [{ x: 1360, y: 800 }], wall?: { x0: number; y0: number; x1: number; y1: number }) {
  setPlaytest(true);
  process.env.UPCLASS_CLERIC_LIGHT = "1";
  const { room } = await makeRoom(server, {
    spawn: { x: 1000, y: 800 },
    slimes,
    monsterBreak: true,
    ...(wall ? { collision: { width: 4000, height: 3000, circles: [], rects: [wall] } } : {}),
  });
  const playerKey = newRequestId("shared");
  async function join(job: string) {
    const sdk = await server.sdk.joinById(room.roomId, {
      playerKey: job === "cleric" ? playerKey : newRequestId("ally-member"),
      name: job + playerKey.split("-")[1],
      [job + "Trial"]: true,
    });
    const player = watch(sdk);
    await (sdk as any).waitForInitialState();
    if (job === "cleric") jobUp(room, player); // (G4.60)
    return player;
  }
  const cleric = await join("cleric");
  const attack = () =>
    sendAndWait(room, cleric, C2S.attack, {
      kind: "basic",
      requestId: newRequestId(),
      aimX: 1360,
      aimY: 800,
      targetId: "slime-1",
    });
  return { room, cleric, join, attack, target: room.monster("slime-1")!.state };
}

async function field() {
  const { room, cleric } = await setup(
    [240, 320, 412, 331, 333, 369].map((x, i) => ({ x: 1000 + x, y: 800 + [0, 0, 0, 120, -100, 150][i]! })),
  );
  room.rng = () => 0.98;
  const fx: LightFx[] = [];
  cleric.sdk.onMessage(LIGHT_EVENT, (e: LightFx) => fx.push(e));
  const attack = (id: string) =>
    sendAndWait(room, cleric, C2S.attack, {
      kind: "skill",
      skillId: id,
      requestId: newRequestId(),
      aimX: 1320,
      aimY: 800,
      targetId: "slime-2",
    });
  const learn = async () => {
    await sendAndWait(room, cleric, C2S.learnSkills, {
      requestId: newRequestId(),
      ranks: { [SOLAR.id]: 5, [VERDICT.id]: 1 },
    });
    await until(() => cleric.growths.at(-1)?.skillRanks[VERDICT.id] === 1);
  };
  return { room, cleric, fx, attack, learn };
}
test("Three seals shatter separately within one five-target verdict", async () => {
  const { room, cleric, fx, attack, learn } = await field();
  await learn();
  await attack(SOLAR.id);
  room.advance(720);
  await until(() => cleric.hits.length === 3);
  room.advance(320);
  await attack(VERDICT.id);
  room.advance(750);
  await until(() => fx.filter((e) => e.kind === "strike" && e.id === VERDICT.id).length === 5);
  assert.equal(fx.filter((e) => e.kind === "strike" && e.combo).length, 3);
  assert.equal(new Set(cleric.hits.slice(3).map((h) => h.targetId)).size, 5);
  await attack(VERDICT.id);
  await until(() => cleric.rejected.length > 0);
  assert.equal(fx.filter((e) => e.kind === "cast").length, 2);
});
test("Cannot use verdict before learning, no bonus on unmarked monsters", async () => {
  const { room, cleric, fx, attack, learn } = await field();
  await attack(VERDICT.id);
  await until(() => cleric.rejected.length === 1);
  await learn();
  await attack(VERDICT.id);
  room.advance(750);
  await until(() => cleric.hits.length === 5);
  assert.equal(fx.filter((e) => e.kind === "strike" && e.combo).length, 0);
});

test("Seals expire four seconds after contact", async () => {
  const { room, cleric, fx, attack, learn } = await field();
  await learn();
  await attack(SOLAR.id);
  room.advance(720);
  await until(() => fx.filter((e) => e.kind === "strike" && e.mark).length === 3);
  room.advance(4130);
  await attack(VERDICT.id);
  room.advance(750);
  await until(() => fx.some((e) => e.kind === "strike" && e.id === VERDICT.id));
  assert.equal(fx.filter((e) => e.kind === "strike" && e.combo).length, 0);
});
test("Server refuses to learn Verdict below Solar rank five", async () => {
  const { room, cleric } = await field();
  const done = new Promise<any>((resolve) => cleric.sdk.onMessage("learnSkillsResult", resolve));
  await sendAndWait(room, cleric, C2S.learnSkills, {
    requestId: newRequestId(),
    ranks: { [SOLAR.id]: 4, [VERDICT.id]: 1 },
  });
  const result = await done;
  assert.equal(result.ok, false);
  assert.equal(result.reason, "needs-prerequisite");
});
test("A cancelled windup never delivers the verdict", async () => {
  const { room, cleric, fx, attack, learn } = await field();
  await learn();
  await attack(VERDICT.id);
  room.advance(110);
  await sendAndWait(room, cleric, C2S.mageCancel, {});
  room.advance(700);
  await until(() => fx.some((e) => e.kind === "cast"));
  assert.equal(cleric.hits.length, 0);
  assert.ok(!fx.some((e) => e.kind === "strike"));
});
async function complete() {
  process.env.UPCLASS_CLERIC_FULL = "1";
  const { room, cleric, join } = await setup(Array.from({ length: 9 }, (_, i) => ({ x: 1100 + i * 11, y: 800 })));
  room.rng = () => 0.98;
  const rt = room["runtimes"].get(cleric.sessionId)!;
  const fx: LightFx[] = [];
  cleric.sdk.onMessage(LIGHT_EVENT, (e: LightFx) => fx.push(e));
  const learn = async (plan = readyPlan) => {
    const done = new Promise<{ ok: boolean; reason?: string }>((resolve) =>
      cleric.sdk.onMessage("learnSkillsResult", resolve),
    );
    await sendAndWait(room, cleric, C2S.learnSkills, { requestId: newRequestId(), ranks: ranksOfPlan(plan) });
    const result = await done;
    assert.ok(result.ok, result.reason);
  };
  await learn();
  for (let i = 1; i <= 9; i++) {
    const m = room.monster("slime-" + i)!;
    m.state.maxHp = m.state.hp = 10000;
    m.stun(60000);
  }
  rt.state.maxHp = 1000;
  rt.state.hp = 250;
  const cast = async (k: Id, targetId?: string, ms = 1050) => {
    await sendAndWait(room, cleric, C2S.attack, {
      kind: "skill",
      skillId: spellId(k),
      requestId: newRequestId(),
      aimX: 1120,
      aimY: 800,
      ...(targetId ? { targetId } : {}),
    });
    if (ms > 0) room.advance(ms);
  };
  const events = (k: Id, kind: LightFx["kind"]) => fx.filter((e) => e.id === spellId(k) && e.kind === kind);
  return { room, cleric, rt, cast, fx, events, learn, join };
}

test("Sun hits eight targets three times and detonates on the third, with one seal heal", async () => {
  const { cast, events, fx, rt } = await complete();
  await cast("lance", "slime-1");
  await cast("sun", "slime-1", 2200);
  await until(() => events("sun", "strike").length >= 24);
  assert.equal(events("sun", "strike").length, 24);
  assert.equal(events("sun", "pulse").length, 3);
  assert.ok(
    events("sun", "strike")
      .slice(0, 16)
      .every((e) => e.kind === "strike" && !e.combo),
  );
  assert.equal(events("sun", "strike").filter((e) => e.kind === "strike" && e.combo).length, 3);
  assert.equal(events("seal", "aid").length, 1);
  const heal = events("seal", "aid")[0]!;
  assert.ok(heal.kind === "aid" && heal.value === 30);
  assert.ok(rt.state.hp >= 280);
  assert.equal(fx.filter((e) => e.kind === "cast").length, 2);
});
test("Water heals, cleanses by rank and ticks five times, even with no enemy selected", async () => {
  const { cast, events, room, cleric, rt, learn } = await complete();
  const meadow = room as LightMeadow;
  meadow.applyAilment(cleric.sessionId, "poison", 20000);
  meadow.applyAilment(cleric.sessionId, "burn", 20000);
  await cast("blessing");
  await until(() => events("blessing", "aid").length === 1);
  assert.ok(rt.state.hp > 250);
  const first = events("blessing", "aid")[0]!;
  assert.ok(first.kind === "aid" && first.bonus.includes("ล้างพิษ") && !first.bonus.includes("ดับไฟ"));
  await cast("stream", "slime-2");
  await cast("tide", undefined, 6100);
  await until(() => events("tide", "aid").length === 5);
  assert.equal(events("stream", "strike").length, 3);
  assert.equal(events("stream", "aid").length, 1);
  assert.equal(events("tide", "strike").length, 30);
  const flow = events("stream", "drain");
  assert.equal(flow.length, 1);
  assert.ok(flow[0]?.kind === "drain" && flow[0].sources.length === 3 && flow[0].target === cleric.sessionId);
  assert.equal(events("tide", "drain").length, 5);
  assert.ok(
    events("tide", "drain").every(
      (e) => e.kind === "drain" && e.sources.length === 6 && e.target === cleric.sessionId,
    ),
  );
  await learn({ ...readyPlan, blessing: 10 });
  await cast("blessing");
  await until(() => events("blessing", "aid").length === 2);
  const last = events("blessing", "aid")[1]!;
  assert.ok(last.kind === "aid" && last.bonus.includes("ดับไฟ") && !last.bonus.includes("ล้างพิษ"));
});
test("Rupture slows four, a ward only breaks once, temple expires and never stacks", async () => {
  const { room, cast, rt, events } = await complete();
  const speed = () => room.monster("slime-1")!["frostSpeed"](room.now);
  await cast("rupture", "slime-1");
  await until(() => events("rupture", "strike").length === 4);
  assert.equal(speed(), 0.8);
  await cast("shield");
  assert.equal(speed(), 1);
  const defend = () => room["defend"](rt, 500, rt.state.hp);
  const first = defend();
  assert.ok(first.absorbed > 0 && first.absorbed <= 200);
  assert.equal(defend().absorbed, 0);
  await until(() => events("heart", "strike").length === 4);
  await cast("temple");
  await until(() => events("temple", "strike").length === 6);
  assert.equal(speed(), 0.7);
  const slow = events("temple", "slow")[0];
  assert.ok(slow?.kind === "slow" && slow.targets.includes("slime-1"));
  const enemy = room.monster("slime-1")!;
  enemy.state.x += 700;
  room.advance(200);
  await until(() => events("temple", "slow").some((e) => e.kind === "slow" && !e.targets.includes("slime-1")));
  assert.equal(speed(), 1);
  enemy.state.x -= 700;
  room.advance(100);
  assert.equal(speed(), 0.7);
  assert.ok(defend().amount < first.amount);
  room.advance(6100);
  assert.equal(speed(), 1);
  assert.equal(defend().amount, first.amount);
});
test("Rank 10 haste synchronizes the animation and hit, cooldown takes 18% off, no old discounts", async () => {
  const { learn, cast, rt, room, events, cleric } = await complete();
  await learn({ ...readyPlan, haste: 10, bell: 10 });
  const before = rt.growth.mp;
  await cast("verdict", "slime-1", 0);
  await until(() => events("verdict", "cast").length === 1);
  const msg = events("verdict", "cast")[0]!;
  assert.ok(msg.kind === "cast");
  assert.equal(msg.ms, 484);
  assert.equal(msg.cd, 2050);
  assert.equal(msg.ms, castMs("verdict", 10));
  assert.equal(rt.growth.mp, before - skillMpCost(spellId("verdict"), readyPlan.verdict));
  const act = cleric.actions.find((a) => a.actionId === msg.action)!;
  assert.equal(act.resolvesAt - act.startedAt, 484);
  assert.equal(rt.actionEndsAt - act.startedAt, 854);
  assert.equal(rt.skillReadyAt.get(spellId("verdict"))! - act.startedAt, 2050);
  room.advance(420);
  assert.equal(room.monster("slime-1")!.state.hp, 10000);
  room.advance(120);
  assert.ok(room.monster("slime-1")!.state.hp < 10000);
  room.advance(740);
  await cast("blessing", undefined, 0);
  await until(() => events("blessing", "cast").length === 1);
  const heal = events("blessing", "cast")[0]!;
  assert.ok(heal.kind === "cast" && heal.ms === 234 && heal.cd === cooldownMs("blessing", 10));
  room.advance(1050);
  await cast("stream", "slime-1");
  await cast("shield");
  await cast("rupture", "slime-1");
  rt.growth.mp = skillMpCost(spellId("blessing"), readyPlan.blessing);
  await cast("blessing", undefined, 0);
  assert.equal(rt.growth.mp, 0);
});
test("G4.50 Cleric spells cost mana by rank: one short is refused and keeps the mana, exact is enough", async () => {
  const { learn, cast, rt, events, cleric } = await complete();
  await learn({ ...readyPlan, blessing: 10 });
  const plan = MANA_BY_RANK.plan;
  MANA_BY_RANK.plan = "medium";
  try {
    const refused = cleric.rejected.length;
    rt.growth.mp = 24;
    await cast("blessing", undefined, 0);
    await until(() => cleric.rejected.length === refused + 1);
    assert.equal(cleric.rejected.at(-1)!.reason, "no-mp");
    assert.equal(rt.growth.mp, 24);
    rt.growth.mp = 25;
    await cast("blessing", undefined, 0);
    await until(() => events("blessing", "cast").length === 1);
    assert.equal(rt.growth.mp, 0);
  } finally {
    MANA_BY_RANK.plan = plan;
  }
});
test("Tide without enemy contacts still heals but draws no return streams", async () => {
  const { room, cast, events } = await complete();
  for (let i = 1; i <= 9; i++) room.monster("slime-" + i)!.state.x += 700;
  await cast("tide", undefined, 6100);
  await until(() => events("tide", "aid").length === 5);
  assert.equal(events("tide", "drain").length, 0);
});
type Member = Awaited<ReturnType<typeof setup>>["cleric"];
/** Everyone joins the leader's party through the real invitation. */
async function teamUp(room: LightMeadow, leader: Member, members: Member[]) {
  const seat = (p: Member) => room["runtimes"].get(p.sessionId)!;
  const ask = async (p: Member, key: string, params: Record<string, unknown>) => {
    const done = new Promise<PartyResult>((resolve) => p.sdk.onMessage(S2C.partyResult, resolve));
    await sendAndWait(room, p, key, { requestId: newRequestId(), ...params });
    const result = await done;
    assert.ok(result.ok, JSON.stringify(result));
  };
  for (const member of [leader, ...members])
    await services.tutorial.apply(seat(member).playerId, { kind: "confirm", step: "join-guild" }, TOWN_MAP_ID);
  for (const member of members) {
    let invites: PartyInvitesEvent | undefined;
    member.sdk.onMessage(S2C.partyInvites, (m: PartyInvitesEvent) => {
      invites = m;
    });
    await ask(leader, C2S.partyInvite, { targetName: seat(member).state.name });
    await until(() => !!invites?.invites.length);
    const inv = invites!.invites[0]!;
    await ask(member, C2S.partyAnswer, { inviteId: inv.inviteId, accept: true, rulesVersion: inv.rules.version });
  }
}

test("G5.209 One shield covers the caster and every party member nearby, never a stranger or someone far away", async () => {
  const { room, cast, cleric, rt, join, events } = await complete();
  const [near, far, stranger] = [await join("warrior"), await join("mage"), await join("archer")];
  for (const p of [near, far, stranger]) p.sdk.onMessage(LIGHT_EVENT, () => {});
  const seat = (p: Member) => room["runtimes"].get(p.sessionId)!;
  for (const p of [near, far, stranger]) seat(p).state.maxHp = seat(p).state.hp = 1000;
  await teamUp(room, cleric, [near, far]);
  seat(far).state.x = rt.state.x + PARTY_BUFF_REACH + 40;
  const taken = (p: PlayerSeat) => room["defend"](p, 500, p.state.hp).absorbed;
  type PlayerSeat = ReturnType<typeof seat>;
  // what AUTO and a plain key press send: no friend chosen
  await cast("shield");
  await until(() => events("shield", "aid").length === 2);
  const got = events("shield", "aid").map((e) => e.kind === "aid" && e.target);
  assert.deepEqual(got.sort(), [cleric.sessionId, near.sessionId].sort());
  assert.ok(taken(rt) > 0, "the caster");
  assert.ok(taken(seat(near)) > 0, "the friend beside the caster");
  assert.equal(taken(seat(far)), 0, "a friend outside the reach");
  assert.equal(taken(seat(stranger)), 0, "someone outside the party");
  // the far friend walks up: the next prayer reaches them too
  seat(far).state.x = rt.state.x + 60;
  room.advance(11000);
  rt.growth.mp = rt.growth.maxMp;
  await cast("shield");
  await until(() => events("shield", "aid").filter((e) => e.kind === "aid" && e.seconds).length === 5);
  assert.ok(taken(seat(far)) > 0);
});

test("G5.209 A blessing with nobody chosen goes to the most hurt party member, a chosen one always gets it", async () => {
  const { room, cast, cleric, rt, join, events } = await complete();
  const [ally, stranger] = [await join("warrior"), await join("mage")];
  for (const p of [ally, stranger]) p.sdk.onMessage(LIGHT_EVENT, () => {});
  const seat = (p: Member) => room["runtimes"].get(p.sessionId)!;
  await teamUp(room, cleric, [ally]);
  const life = (p: Member, hp: number) => { seat(p).state.maxHp = 1000; seat(p).state.hp = hp; };
  const last = () => { const e = events("blessing", "aid").at(-1)!; return e.kind === "aid" ? e.target : ""; };
  const bless = async (n: number, target?: string) => {
    rt.growth.mp = rt.growth.maxMp;
    await cast("blessing", target);
    await until(() => events("blessing", "aid").length === n);
    room.advance(3500);
  };
  life(stranger, 10); life(ally, 300); rt.state.maxHp = 1000; rt.state.hp = 600;
  await bless(1);
  assert.equal(last(), ally.sessionId);
  life(ally, 1000); rt.state.hp = 600;
  await bless(2);
  assert.equal(last(), cleric.sessionId);
  // the player picked themselves although the friend is worse off
  life(ally, 100); rt.state.hp = 600;
  await bless(3, cleric.sessionId);
  assert.equal(last(), cleric.sessionId);
  // everyone healthy: stays on the caster, never lost
  life(ally, 1000); rt.state.hp = 1000;
  await bless(4);
  assert.equal(last(), cleric.sessionId);
});

test("G5.209 The Archer's wing speeds up the party nearby and never replaces a friend's better one", async () => {
  const { room, cleric, rt, join } = await complete();
  const [archer, far, stranger] = [await join("archer"), await join("mage"), await join("warrior")];
  const seat = (p: Member) => room["runtimes"].get(p.sessionId)!;
  await teamUp(room, cleric, [archer, far]);
  seat(far).state.x = seat(archer).state.x + PARTY_BUFF_REACH + 40;
  const known = room["skillRank"].bind(room);
  let rank = 3;
  room["skillRank"] = (who, id) => (id === WING.id ? (who === seat(archer) ? rank : 0) : known(who, id));
  const fly = () => sendAndWait(room, archer, C2S.attack, { kind: "skill", skillId: WING.id, requestId: newRequestId(), aimX: 0, aimY: 0 });
  await fly();
  const now = () => room["now"];
  assert.equal(wingFactor(seat(archer).state, now()), 1.09);
  assert.equal(wingFactor(rt.state, now()), 1.09, "the party member beside the Archer");
  assert.equal(wingFactor(seat(far).state, now()), 1, "a friend outside the reach");
  assert.equal(wingFactor(seat(stranger).state, now()), 1, "someone outside the party");
  // a friend already carries a stronger wing
  rt.state.wingRank = 5;
  rt.state.wingUntil = now() + 120_000;
  rank = 2;
  room.advance(60_500);
  seat(archer).growth.mp = seat(archer).growth.maxMp;
  await fly();
  assert.equal(wingFactor(seat(archer).state, now()), 1.06);
  assert.equal(wingFactor(rt.state, now()), 1.15);
});

test("Party targeting refuses strangers and heals the lowest ally with mercy on the caster", async () => {
  const { room, cast, cleric, rt, join, events } = await complete();
  const ally = await join("warrior");
  ally.sdk.onMessage(LIGHT_EVENT, () => {});
  const peer = room["runtimes"].get(ally.sessionId)!;
  peer.state.maxHp = 1000;
  peer.state.hp = 50;
  await cast("blessing", ally.sessionId, 50);
  await until(() => cleric.rejected.length === 1);
  assert.equal(events("blessing", "aid").length, 0);
  await teamUp(room, cleric, [ally]);
  await cast("stream", "slime-1");
  await cast("blessing", ally.sessionId);
  await cast("shield", ally.sessionId);
  await until(() => events("shield", "aid").length === 2);
  for (const key of ["stream", "blessing", "shield"] as const)
    assert.ok(events(key, "aid").some((e) => e.kind === "aid" && e.target === peer.sessionId && e.value > 0), key);
  assert.ok(events("mercy", "aid").some((e) => e.kind === "aid" && e.target === rt.sessionId && e.value > 0));
  assert.ok(events("stream", "drain").some((e) => e.kind === "drain" && e.target === peer.sessionId));
  assert.ok(room["defend"](peer, 500, peer.state.hp).absorbed > 0);
});

test("The isolated point budget covers every rank and excess spending is impossible", async () => {
  const { learn, cleric } = await complete();
  const max = { ...readyPlan };
  for (const skill of Object.values(byId)) max[skill.id] = skill.max;
  await learn(max);
  await until(() => cleric.growths.at(-1)?.skillPoints === 0);
  assert.deepEqual({ ...cleric.growths.at(-1)!.skillRanks }, ranksOfPlan(max));
});
test("Support cooldown and mana checks happen before applying a ward or healing", async () => {
  const { rt, cleric, cast, events } = await complete();
  await cast("shield");
  await cast("shield", undefined, 0);
  await until(() => cleric.rejected.length === 1);
  rt.growth.mp = 0;
  await cast("blessing", undefined, 0);
  await until(() => cleric.rejected.length === 2);
  assert.equal(events("shield", "aid").length, 1);
  assert.equal(events("blessing", "aid").length, 0);
  assert.equal(rt.growth.mp, 0);
});

test("All nine spells wait for the release cue and include time for recovery", async () => {
  const { room, cleric, rt, cast, fx } = await complete();
  for (const key of firstSlot) {
    rt.growth.mp = 120;
    await cast(key, supports.includes(key) ? undefined : "slime-1", 0);
    const find = () => fx.find(e => e.id === spellId(key) && e.kind === "cast");
    await until(() => !!find());
    const cue = find()!;
    assert.ok(cue.kind === "cast");
    const action = cleric.actions.find(a => a.actionId === cue.action)!;
    const release = castMs(key, readyPlan.haste);
    assert.ok(release > 0 && release > castMs(key, 10));
    assert.equal(cue.ms, release);
    assert.equal(action.resolvesAt - action.startedAt, release);
    const total = release + recoveryMs(key);
    assert.equal(rt.actionEndsAt - action.startedAt, total);
    assert.equal(Math.round(CLERIC_CLOCK * CLERIC_BASIC.durationMs / action.rate!), total);
    const fired = () => fx.some(e => e.id === spellId(key) && e.kind !== "cast");
    room.advance(release - 80);
    assert.ok(!fired(), key + " fired early");
    room.advance(160);
    await until(fired);
    room.advance(total - release + 60);
  }
});
test("Cancel during the prayer prevents the queued heal or ward", async () => {
  const { room, cleric, cast, events, rt } = await complete();
  for (const key of ["blessing", "shield"] as const) {
    // Prevent out-of-combat regeneration from masking a failed cancellation.
    rt.lastDamagedAt = room.now;
    const hp = rt.state.hp;
    await cast(key, undefined, 75);
    await until(() => events(key, "cast").length === 1);
    await sendAndWait(room, cleric, C2S.mageCancel, {});
    room.advance(920);
    assert.equal(events(key, "cast").length, 1);
    assert.equal(events(key, "aid").length, 0);
    assert.equal(rt.state.hp, hp);
    assert.equal(room["defend"](rt, 100, hp).absorbed, 0);
  }
});
