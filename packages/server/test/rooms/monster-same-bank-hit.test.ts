// (G6.91 แชมป์ 25 ธ.ค. 2026 · เจ้าของเจอ "ตีปูหินแล้วเลือดไม่ลด ขึ้น 0") คนที่เดินถึงมอนได้ต้องตีเข้าเสมอ · เจ้าของไฟล์: แชมป์
// เดิม: มอนเลิกไล่ (ติดของ 1.2 วินาที ข้ามน้ำ หรือไกลบ้านเกิน leash) แล้วไม่รับดาเมจจากทุกคนนานสุด 20 วินาที แม้ยืนตีอยู่ข้างๆ
// ตอนนี้: ช่วงไม่รับดาเมจกันเฉพาะคนที่ยืนคนละฝั่งลำธาร (acrossStream) · ตีข้ามน้ำยังไม่ได้อะไรเหมือน G6.2
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, FIRST_MAP } from "@upclass/shared";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { meadowCrowdPlans } from "@upclass/shared/data/meadow-crowd.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { WARRIOR_SKILL1 } from "@upclass/shared/data/warrior.ts";
import { ARCHER_BASIC } from "@upclass/shared/data/archer.ts";
import { compileCollision, emptyCollisionWorld, nearestFree, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { distance } from "@upclass/shared/rules/geometry.ts";
import { createRng } from "@upclass/shared/rules/random.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { currentFieldRoomConfig, isWaterProp, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { setPlaytest } from "../../src/playtest.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { MEADOW_STREAM, MonsterBrain, acrossStream, type MonsterHost } from "../../src/rooms/monsters.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { joinReady, makeRoom, newRequestId, sendAndWait, until, watch, type TestPlayer } from "./helpers.ts";

let colyseus: ColyseusTestServer;
before(async () => { colyseus = await bootFreePort(createServer(createMemoryServices())); });
afterEach(async () => { resetFieldRoomConfig(); setPlaytest(false); await colyseus.cleanup(); });
after(async () => { await colyseus.shutdown(); });

const MEADOW = compileCollision(MEADOW_01);
const MEADOW_SIGHT = compileCollision({ ...MEADOW_01, props: MEADOW_01.props.filter((p) => !isWaterProp(p.id)) });
const LANDS = Math.ceil(WARRIOR_SKILL1.beats[0]!.atMs / 50) * 50;
const SWEEP_EVERY = Math.ceil(WARRIOR_SKILL1.cooldownMs / 50) * 50;
const GIVE_UP = currentFieldRoomConfig().slimeGiveUpReset!;

/** คอกปิดสี่ด้านฝั่งตะวันตกของลำธาร: สไลม์ในคอกไล่คนนอกคอกไม่ถึง (ติดของฝั่งเดียวกัน ไม่เกี่ยวกับน้ำ) */
const PEN_HOME = { x: 1000, y: 800 };
const PEN: CollisionWorld = {
  ...emptyCollisionWorld(FIRST_MAP.width, FIRST_MAP.height),
  rects: [
    { x0: 860, y0: 640, x1: 1140, y1: 660 },
    { x0: 860, y0: 940, x1: 1140, y1: 960 },
    { x0: 860, y0: 640, x1: 880, y1: 960 },
    { x0: 1120, y0: 640, x1: 1140, y1: 960 },
  ],
};

const sweepAt = (room: FieldRoom, who: TestPlayer, at: { x: number; y: number }) =>
  sendAndWait(room, who, C2S.attack, { requestId: newRequestId(), kind: "skill", skillId: "warrior.skill1", aimX: at.x, aimY: at.y });

/** ฟันปกติใส่ตัวแรก (ดาเมจน้อยกว่าดาบกวาด ตีได้หลายครั้งก่อนตาย) */
const slashAt = (room: FieldRoom, who: TestPlayer, at: { x: number; y: number }) =>
  sendAndWait(room, who, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: at.x, aimY: at.y, targetId: "slime-1" });

/** จดทุกดาเมจที่ห้องคิดกับมอน (0 = โดนตอนไม่รับดาเมจ) */
function logDamage(brain: MonsterBrain): { by: string; dealt: number }[] {
  const log: { by: string; dealt: number }[] = [];
  const onDamaged = brain.onDamaged.bind(brain);
  brain.onDamaged = (playerId, sessionId, dealt, from, push) => { log.push({ by: sessionId, dealt }); onDamaged(playerId, sessionId, dealt, from, push); };
  return log;
}

/** เดินเวลาจนมอนเลิกไล่ (โหมดเดินกลับบ้าน) */
function advanceUntilGaveUp(room: FieldRoom, id = "slime-1"): number {
  const brain = room.monster(id)!;
  for (let ms = 0; ms < 8000; ms += 50) {
    room.advance(50);
    if (brain.targetSession === null && brain.state.mode === "wander") return ms + 50;
  }
  throw new Error(`มอนไม่เลิกไล่ (โหมด ${brain.state.mode})`);
}

test("G6.91 สไลม์ติดของแล้วเลิกไล่ คนที่ยืนข้างๆ ฝั่งเดียวกันตีแล้วดาเมจเข้า สไลม์หันมาสู้", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [PEN_HOME], spawn: { x: 1250, y: 800 }, collision: PEN, sight: emptyCollisionWorld(FIRST_MAP.width, FIRST_MAP.height) });
  const a = await joinReady(colyseus, room, "key-g691-stuck", "A");
  const me = room.state.players.get(a.sessionId)!;
  const brain = room.monster("slime-1")!;
  assert.deepEqual(brain.giveUpReset, GIVE_UP, "ค่าเริ่มของเกม: ตัวเลือก ข เปิด");
  await sweepAt(room, a, brain.state);
  room.advance(LANDS);
  const afterFirst = brain.state.hp;
  assert.ok(afterFirst < SLIME_LEAF.maxHp, "ครั้งแรกเข้า");
  advanceUntilGaveUp(room);
  assert.equal(brain.state.hp, afterFirst, "ติดของฝั่งเดียวกัน: เลิกไล่แต่ไม่เติมเลือด (เหมือนแผนที่อื่น)");

  // เดินมายืนข้างตัวแล้วตี
  room.advance(SWEEP_EVERY);
  me.x = brain.state.x + 60;
  me.y = brain.state.y;
  assert.equal(acrossStream(MEADOW_STREAM, me, brain.state), false, "ฝั่งเดียวกัน");
  await slashAt(room, a, brain.state);
  room.advance(LANDS);
  assert.ok(brain.state.hp < afterFirst && brain.state.hp > 0, `ดาเมจเข้า (เลือด ${afterFirst} → ${brain.state.hp})`);
  await until(() => a.hits.length >= 2, "ผลการตีสองครั้ง");
  assert.ok(a.hits.every((h) => h.targetKind !== "monster" || h.damage > 0), "เลขที่เครื่องผู้เล่นได้ไม่ใช่ 0");
  assert.equal(brain.targetSession, a.sessionId, "หันมาสู้");
  for (let ms = 0; ms < 5000 && me.hp === me.maxHp; ms += 50) {
    me.x = brain.state.x + 45;
    me.y = brain.state.y;
    room.advance(50);
  }
  assert.ok(me.hp < me.maxHp, "ตีกลับ");
});

test("G6.91 ปูหินลำธาร: ติดของแล้วเลิกไล่ ไม่ไล่เองจนกว่าจะโดนตีอีกครั้ง โดนแล้วไล่ต่อ เลือดไม่เด้งเต็ม", () => {
  const crab = meadowCrowdPlans().find((p) => p.id === "band-m17")!;
  let now = 0;
  const player = { x: 1250, y: 800, hp: 1_000_000 };
  const host: MonsterHost = {
    get now() { return now; },
    rng: createRng(7),
    collision: PEN,
    targetablePlayer: (sid) => (sid === "s1" ? (player as never) : undefined),
    targetablePlayers: () => [["s1", player as never]],
    sessionOfPlayer: () => "s1",
    newActionId: () => `a${now}`,
    broadcastAction: () => {},
    resolveMonsterAttack: () => {},
  };
  const b = new MonsterBrain("m", crab.def, PEN_HOME, host, GIVE_UP, MEADOW_STREAM);
  const run = (ms: number) => { for (let t = 0; t < ms; t += 50) { now += 50; b.update(host, 0.05); } };
  const hit = () => { assert.equal(b.shieldedFrom(player), false, "ฝั่งเดียวกันไม่ถูกกัน"); b.state.hp -= 5; b.onDamaged("p1", "s1", 5, player, 0); };
  hit();
  run(4000);
  assert.equal(b.targetSession, null, "เลิกไล่แล้ว");
  assert.equal(b.state.hp, crab.def.maxHp - 5);
  run(10_000);
  assert.equal(b.targetSession, null, "ผู้เล่นยังอยู่ที่เดิม แต่ไม่ไล่เองจนกว่าจะโดนตี (passiveUntilHit)");
  hit();
  run(100);
  assert.equal(b.targetSession, "s1", "โดนตีแล้วไล่ต่อ");
  assert.equal(b.state.mode, "chase");
  for (let i = 0; i < 6; i++) { run(2000); hit(); }
  assert.equal(b.state.hp, crab.def.maxHp - 40, "ตี 8 ครั้งเลือดลดครบ 8 ครั้ง ไม่เด้งเต็มระหว่างทาง");
});

test("G6.91 ลากเกิน leash: เลือดเต็มครั้งเดียว ตีระหว่างเดินกลับเข้าทุกครั้ง ไม่เติมซ้ำจนตาย", async (t) => {
  const { room } = await makeRoom(colyseus, { slimes: [PEN_HOME], spawn: { x: 1150, y: 800 } });
  const a = await joinReady(colyseus, room, "key-g691-leash", "A");
  const me = room.state.players.get(a.sessionId)!;
  const brain = room.monster("slime-1")!;
  const slime = brain.state;
  const exp0 = me.exp;
  await sweepAt(room, a, slime);
  room.advance(LANDS);
  let far = 0;
  const away = () => distance(slime, PEN_HOME);
  for (let ms = 0; away() <= SLIME_LEAF.leashRadius && ms < 20_000; ms += 50) {
    me.x = slime.x + 200;
    me.y = slime.y;
    room.advance(50);
  }
  room.advance(50);
  assert.equal(slime.hp, SLIME_LEAF.maxHp, "เกิน leash เลือดเต็มหนึ่งครั้ง (กติกา G6.2)");
  const seen = [slime.hp];
  for (let i = 0; i < 20 && slime.hp > 0; i++) {
    // ยืนล่อด้านนอก: โดนตีแล้วไล่ออกมาข้ามเส้น leash อีกทุกครั้ง ทางที่เคยเติมเลือดซ้ำได้
    for (let ms = 0; ms < 900; ms += 50) {
      me.x = slime.x + 150;
      me.y = slime.y;
      room.advance(50);
      far = Math.max(far, away());
    }
    const hp = slime.hp;
    await slashAt(room, a, slime);
    room.advance(LANDS);
    assert.ok(slime.hp < hp, `ครั้งที่ ${i + 1} ดาเมจเข้า (${hp} → ${slime.hp})`);
    seen.push(slime.hp);
  }
  t.diagnostic(`เลือด ${seen.join(" → ")} · ไกลบ้านสุด ${far.toFixed(0)}`);
  assert.ok(slime.hp <= 0, "ตาย");
  assert.ok(seen.length > 4 && far > SLIME_LEAF.leashRadius && far < SLIME_LEAF.leashRadius + 80, "สู้กันแถวเส้น leash จริง");
  await room.settleSaves();
  assert.ok(me.exp > exp0, "ได้ EXP");
});

test("G6.91 ลากต่อหลังเกิน leash ไม่ได้: ตีแหย่แล้ววิ่งหนีออกไปเรื่อยๆ มอนไม่ตามออกไป และตีสวนคนที่ยืนในระยะ", () => {
  let now = 0;
  const player = { x: 1100, y: 800, hp: 1_000_000 };
  let struck = 0;
  const host: MonsterHost = {
    get now() { return now; },
    rng: createRng(7),
    collision: emptyCollisionWorld(FIRST_MAP.width, FIRST_MAP.height),
    targetablePlayer: (sid) => (sid === "s1" ? (player as never) : undefined),
    targetablePlayers: () => [["s1", player as never]],
    sessionOfPlayer: () => "s1",
    newActionId: () => `a${now}`,
    broadcastAction: () => {},
    resolveMonsterAttack: (_m, attack) => { attack.landed = true; struck += 1; },
  };
  // ทุกชนิดของทุ่งใบอ่อน รวมด้วงที่พุ่งไปข้างหน้าหลังตี
  for (const def of new Map(meadowCrowdPlans().map((p) => [p.def.typeId, p.def])).values()) {
    const b = new MonsterBrain("m", def, PEN_HOME, host, GIVE_UP, MEADOW_STREAM);
    const poke = () => { if (!b.shieldedFrom(player)) b.onDamaged("p1", "s1", 1, player, 0); };
    let far = 0, late = 0;
    struck = 0;
    b.state.x = PEN_HOME.x + def.leashRadius - 60;
    poke();
    for (let t = 0; t < 120_000; t += 50) {
      now += 50;
      // ผู้เล่นยืนล่อด้านนอกในระยะตีของมอนตลอด 2 นาที ตีแหย่ทุก 4 วินาทีในนาทีแรก แล้วยืนล่อเฉยๆ
      player.x = b.state.x + 45;
      player.y = b.state.y;
      if (t < 60_000 && t % 4000 === 0) poke();
      b.update(host, 0.05);
      const d = distance(b.state, b.home);
      if (t < 60_000) far = Math.max(far, d); else late = Math.max(late, t > 100_000 ? d : 0);
    }
    assert.ok(struck >= 5, `${def.typeId}: ตีสวนคนที่ยืนตีอยู่ (${struck} ครั้ง)`);
    assert.ok(late < def.leashRadius, `${def.typeId}: ไม่โดนตีแล้วเดินกลับ ไม่ยืนให้ล่อ (ท้ายสุดไกลบ้าน ${late.toFixed(0)})`);
    assert.ok(far < def.leashRadius * 1.6, `${def.typeId}: ไกลสุด ${far.toFixed(0)} ไม่ไปเรื่อยๆ`);
  }
});

test("G6.91 × G6.2 ช่วงเดียวกัน: คนข้ามน้ำตีได้ 0 คนฝั่งเดียวกันตีเข้า", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 4576, y: 1450 }], spawn: { x: 4786, y: 1450 }, collision: MEADOW });
  const a = await joinReady(colyseus, room, "key-g691-far", "Far");
  const b = await joinReady(colyseus, room, "key-g691-near", "Near");
  const c = await joinReady(colyseus, room, "key-g691-far2", "Far2");
  const A = room.state.players.get(a.sessionId)!, B = room.state.players.get(b.sessionId)!;
  const brain = room.monster("slime-1")!;
  const slime = brain.state;
  // บ้านไกลจากจุดนี้: ช่วงไม่รับดาเมจไม่หมดเพราะถึงบ้าน
  brain.home = { x: 4200, y: 1450 };
  B.x = 4000;
  B.y = 1200;
  await sweepAt(room, a, slime);
  room.advance(LANDS);
  room.advance(100);
  assert.equal(slime.hp, SLIME_LEAF.maxHp, "ตีข้ามน้ำ: เลิกไล่ เลือดเต็ม");
  assert.equal(brain.shielded, true);
  const log = logDamage(brain);
  await sweepAt(room, c, slime);
  room.advance(LANDS);
  assert.deepEqual(log, [{ by: c.sessionId, dealt: 0 }], "คนข้ามน้ำอีกคนตีได้ 0");
  assert.equal(slime.hp, SLIME_LEAF.maxHp);
  assert.equal(brain.targetSession, null, "ไม่หันไปไล่คนข้ามน้ำ (passiveUntilHit ยังอยู่)");

  const at = nearestFree(MEADOW, slime.x - 70, slime.y, PLAYER.bodyRadius);
  B.x = at.x;
  B.y = at.y;
  await sweepAt(room, b, slime);
  room.advance(LANDS);
  const hp = slime.hp;
  assert.ok(hp < SLIME_LEAF.maxHp, "คนฝั่งเดียวกันตีเข้าทันที");
  assert.equal(brain.targetSession, b.sessionId);
  assert.equal(brain.damageBy.size, 1, "มีแต่คนฝั่งเดียวกันในรายชื่อ");
  // คนฝั่งเดียวกันสู้อยู่ ไม่ได้เปิดทางให้คนข้ามน้ำตีฟรีในช่วงเดิม
  room.advance(SWEEP_EVERY);
  A.x = 4786;
  A.y = slime.y;
  await sweepAt(room, a, slime);
  room.advance(LANDS);
  assert.deepEqual(log.at(-1), { by: a.sessionId, dealt: 0 }, `ห่าง ${distance(A, slime).toFixed(0)}`);
  assert.equal(brain.damageBy.size, 1, "คนข้ามน้ำยังไม่ได้ส่วนแบ่ง");
});

test("G6.91 Archer ฝั่งเดียวกันเล็งและยิงมอนที่กำลังเดินกลับได้ ดอกแรกเข้า", async () => {
  setPlaytest(true);
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 4576, y: 1450 }], spawn: { x: 4786, y: 1450 }, collision: MEADOW, sight: MEADOW_SIGHT });
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey: "key-g691-archer", name: "Bow", archerTrial: true })) as SdkRoom;
  const p = watch(sdk);
  await (sdk as any).waitForInitialState();
  const me = room.state.players.get(p.sessionId)!;
  const brain = room.monster("slime-1")!;
  brain.home = { x: 4200, y: 1450 };
  const shoot = async () => {
    await sendAndWait(room, p, C2S.attack, { requestId: newRequestId("arrow"), kind: "basic", aimX: brain.state.x, aimY: brain.state.y, targetId: "slime-1" });
    room.advance(ARCHER_BASIC.durationMs + 50);
  };
  await shoot();
  room.advance(100);
  assert.equal(brain.state.hp, SLIME_LEAF.maxHp, "ยิงข้ามน้ำ: เลือดเต็ม");
  assert.equal(brain.shielded, true);
  await shoot();
  assert.equal(brain.state.hp, SLIME_LEAF.maxHp, "ยิงข้ามน้ำซ้ำไม่ได้");
  await until(() => p.rejected.some((r) => r.reason === "mage-no-target"), "ยิงข้ามน้ำใส่ตัวที่เลิกไล่: ไม่มีเป้า");

  const at = nearestFree(MEADOW, brain.state.x - 150, brain.state.y, PLAYER.bodyRadius);
  me.x = at.x;
  me.y = at.y;
  await shoot();
  assert.ok(brain.state.hp < SLIME_LEAF.maxHp, "ข้ามมาฝั่งเดียวกันแล้วดอกแรกเข้า");
  assert.equal(brain.targetSession, p.sessionId);
});
