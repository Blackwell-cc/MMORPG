// (G3.9 + G3.10 แชมป์ ทีม H 25 ธ.ค. 2026 เจ้าของสั่ง) ตีหมู่ทุกอาชีพ และโล่กับเลือดลดพร้อมกัน ในห้องแมพจริง
// ตัวสุ่ม 0.1 ไม่ติดคริติคอล · Warrior Lv.1 ตีปกติ 18 · ค่าตั้งต้นใน shared/src/data/group-combat.ts
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { C2S, FIRST_MAP, type HitEvent } from "@upclass/shared";
import { GROUP_HITS, GROUP_HIT_INDEX, SHIELD_FLOW } from "@upclass/shared/data/group-combat.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { WARRIOR_COMBAT, WARRIOR_SKILL1 } from "@upclass/shared/data/warrior.ts";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { setPlaytest } from "../../src/playtest.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { join, joinReady, makeRoom, newRequestId, sendAndWait, until, watch, type TestPlayer } from "./helpers.ts";

let colyseus: ColyseusTestServer;

before(async () => {
  colyseus = await bootFreePort(createServer(createMemoryServices()));
});
afterEach(async () => {
  setPlaytest(false);
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
});

const SPAWN = { x: 1000, y: 800 };
const MELEE_SIDE = GROUP_HITS.melee.sidePct / 100;
const slime = (room: FieldRoom, n: number) => room.monster(`slime-${n}`)!;
const monsterHits = (p: TestPlayer) => p.hits.filter((h) => h.targetKind === "monster");
const basic = (room: FieldRoom, p: TestPlayer, target: string, at: Point) =>
  sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), kind: "basic", targetId: target, aimX: at.x, aimY: at.y });
const runtime = (room: FieldRoom, p: TestPlayer) => (room as any).runtimes.get(p.sessionId);

test("G3.9 ตีปกติดาบ: ตัวอื่นในวงดาบโดน 70% รหัสจังหวะของตัวเอง · หลังตัว นอกระยะ ไม่โดน", async () => {
  const main = { x: 1100, y: 800 };
  const { room } = await makeRoom(colyseus, {
    slimes: [main, { x: 1080, y: 880 }, { x: 900, y: 800 }, { x: 1000, y: 1100 }],
    spawn: SPAWN,
  });
  const a = await join(colyseus, room, "key-group-swing", "A");
  await basic(room, a, "slime-1", main);
  room.advance(200);
  await until(() => monsterHits(a).length === 2, "ตัวหลัก + ตัวข้าง");
  const side = Math.round(18 * MELEE_SIDE);
  assert.deepEqual([1, 2, 3, 4].map((n) => slime(room, n).state.hp), [120 - 18, 120 - side, 120, 120]);
  const view = (h: HitEvent) => [h.targetId, h.hitIndex, h.damage, h.side ?? false];
  assert.deepEqual(monsterHits(a).map(view), [["slime-1", 0, 18, false], ["slime-2", GROUP_HIT_INDEX, side, true]]);
  const keys = new Set(monsterHits(a).map((h) => `${h.actionId}|${h.hitIndex}|${h.targetId}`));
  assert.equal(keys.size, 2, "รหัสฮิตไม่ซ้ำกัน");
});

test("G3.9 ตีปกติดาบโดนรวมไม่เกิน 5 ตัว เลือกตัวที่ใกล้ผู้เล่นก่อน", async () => {
  const main = { x: 1100, y: 800 };
  const { room } = await makeRoom(colyseus, {
    slimes: [main, { x: 1090, y: 740 }, { x: 1090, y: 860 }, { x: 1060, y: 700 }, { x: 1060, y: 900 }, { x: 1130, y: 770 }, { x: 1130, y: 830 }],
    spawn: SPAWN,
  });
  const a = await join(colyseus, room, "key-group-max", "A");
  await basic(room, a, "slime-1", main);
  room.advance(200);
  await until(() => monsterHits(a).length === GROUP_HITS.melee.maxTargets, "โดน 5 ตัว");
  room.advance(100);
  assert.equal(monsterHits(a).length, 5);
  assert.deepEqual([6, 7].map((n) => slime(room, n).state.hp), [120, 120], "สองตัวที่ไกลกว่าไม่โดน");
});

test("G3.9 ฮิตข้างไม่นับสะสม: คมสายฟ้านับครั้งละ 1 ต่อการตี แม้โดนหลายตัว", async () => {
  const main = { x: 1100, y: 800 };
  const { room } = await makeRoom(colyseus, { slimes: [main, { x: 1080, y: 880 }, { x: 1080, y: 720 }], spawn: SPAWN });
  const a = await join(colyseus, room, "key-group-edge", "A");
  runtime(room, a).growth.record.skillsLearned["warrior.edge"] = 1;
  for (const n of [1, 2]) {
    await basic(room, a, "slime-1", main);
    room.advance(450);
    assert.equal(runtime(room, a).swordHits, n, `ตีครั้งที่ ${n}`);
  }
  assert.ok(slime(room, 2).state.hp < 120 && slime(room, 3).state.hp < 120, "ตัวข้างโดนทั้งสองตัว");
  const edgeHits = monsterHits(a).filter((h) => h.hitIndex > 0 && h.hitIndex < GROUP_HIT_INDEX);
  assert.equal(edgeHits.length, 0, "ยังไม่ถึงครั้งที่สาม คมสายฟ้าไม่ชิ่ง");
});

test("G3.9 ดาบกวาด (ท่าพื้นที่) ยังโดนเต็มทุกตัว สูงสุด 8 เหมือนเดิม · ตัวข้าง 70% ใช้เฉพาะตีปกติและผ่าหนัก", async () => {
  const at = (deg: number, r: number) => ({ x: SPAWN.x + r * Math.cos((deg * Math.PI) / 180), y: SPAWN.y + r * Math.sin((deg * Math.PI) / 180) });
  const ring = [-60, -40, -20, 0, 20, 40, 60].map((deg) => at(deg, 120));
  const { room } = await makeRoom(colyseus, { slimes: [at(0, 80), ...ring, at(-10, 150)], spawn: SPAWN });
  const a = await joinReady(colyseus, room, "key-group-sweep", "A");
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "skill", skillId: "warrior.skill1", aimX: 1200, aimY: 800 });
  room.advance(350);
  await until(() => monsterHits(a).length === WARRIOR_COMBAT.maxTargetsPerBeat, "โดน 8 ตัว");
  const sweep = WARRIOR_SKILL1.beats[0]!.damage;
  assert.deepEqual(Array.from({ length: 9 }, (_, i) => SLIME_LEAF.maxHp - slime(room, i + 1).state.hp), [...Array(8).fill(sweep), 0], "8 ตัวใกล้สุดเต็ม ตัวที่ 9 ไม่โดน");
  assert.ok(monsterHits(a).every((h) => !h.side && h.hitIndex === 0));
});

/** ผู้เล่นสายธนูหรือเวท (สวิตช์ทดลองอาชีพ) */
async function ranged(room: FieldRoom, key: string, role: "archer" | "mage"): Promise<TestPlayer> {
  setPlaytest(true);
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey: key, name: role, mageTrial: role === "mage", archerTrial: role === "archer" })) as SdkRoom;
  const p = watch(sdk);
  await until(() => p.growths.length > 0, "เข้าห้อง");
  return p;
}

for (const role of ["mage"] as const) {
  test(`G3.9 ${role}: ตีปกติกระจายรอบจุดโดน ${GROUP_HITS.ranged.radius} px ตัวข้าง 50% · นอกวงไม่โดน`, async () => {
    const main = { x: 1300, y: 800 };
    const { room } = await makeRoom(colyseus, {
      slimes: [main, { x: 1360, y: 830 }, { x: 1300, y: 950 }],
      spawn: SPAWN,
      sight: emptyCollisionWorld(FIRST_MAP.width, FIRST_MAP.height),
    });
    for (const n of [1, 2, 3]) slime(room, n).state.hp = 1000;
    const p = await ranged(room, `key-group-${role}`, role);
    await sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), kind: "basic", targetId: "slime-1", aimX: main.x, aimY: main.y });
    for (let t = 0; t < 1500 && monsterHits(p).length < 2; t += 50) room.advance(50);
    await until(() => monsterHits(p).length === 2, "ตัวหลัก + ตัวข้าง");
    const [hit, splash] = monsterHits(p);
    assert.equal(hit!.targetId, "slime-1");
    assert.deepEqual([splash!.targetId, splash!.hitIndex, splash!.side], ["slime-2", GROUP_HIT_INDEX, true]);
    assert.ok(Math.abs(splash!.damage - hit!.damage * GROUP_HITS.ranged.sidePct / 100) <= 1, `${splash!.damage} ≈ ครึ่งของ ${hit!.damage}`);
    assert.equal(slime(room, 3).state.hp, 1000, "ห่างจุดโดน 150 ไม่โดน");
  });
}

// (G3.14 เจ้าของสั่ง 27 ธ.ค.) ลูกธนูโดนตัวหน้าสุดตัวเดียว · ยิงที่ว่างก็โดนมอนที่ลูกบินผ่าน
const shoot = (room: FieldRoom, p: TestPlayer, aim: Point, targetId?: string) =>
  sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: aim.x, aimY: aim.y, ...(targetId ? { targetId } : {}) });
const pathRoom = async (slimes: Point[]) => {
  const { room } = await makeRoom(colyseus, { slimes, spawn: SPAWN, sight: emptyCollisionWorld(FIRST_MAP.width, FIRST_MAP.height) });
  slimes.forEach((_, i) => { slime(room, i + 1).state.hp = 1000; });
  return room;
};
/** ปล่อยให้ลูกบินจนจบ (ระยะยิงสุดของทั้งสองอาชีพ < 1.5 วินาที) */
const fly = (room: FieldRoom) => { for (let t = 0; t < 1500; t += 50) room.advance(50); };
const hurt = (room: FieldRoom, n: number) => Array.from({ length: n }, (_, i) => i + 1).filter((i) => slime(room, i).state.hp < 1000);

test("G3.14 ธนูตีปกติ: โดนตัวเดียว ตัวที่ยืนชิดเป้าไม่โดนด้วย", async () => {
  const room = await pathRoom([{ x: 1300, y: 800 }, { x: 1340, y: 830 }, { x: 1300, y: 760 }]);
  const p = await ranged(room, "key-arrow-one", "archer");
  await shoot(room, p, { x: 1300, y: 800 }, "slime-1");
  fly(room);
  await until(() => monsterHits(p).length > 0, "โดนเป้า");
  assert.deepEqual(hurt(room, 3), [1]);
  assert.equal(monsterHits(p).length, 1);
});

test("G3.14 ธนูตีปกติล็อกตัวหลัง: ตัวที่ยืนขวางแนวข้างหน้ารับแทน · ตัวที่ยืนเยื้องไม่รับ", async () => {
  const blocked = await pathRoom([{ x: 1350, y: 800 }, { x: 1200, y: 802 }]);
  const a = await ranged(blocked, "key-arrow-block", "archer");
  await shoot(blocked, a, { x: 1350, y: 800 }, "slime-1");
  fly(blocked);
  await until(() => monsterHits(a).length > 0, "โดนตัวขวาง");
  assert.deepEqual(hurt(blocked, 2), [2]);
  const clear = await pathRoom([{ x: 1350, y: 800 }, { x: 1200, y: 850 }]);
  const b = await ranged(clear, "key-arrow-clear", "archer");
  await shoot(clear, b, { x: 1350, y: 800 }, "slime-1");
  fly(clear);
  await until(() => monsterHits(b).length > 0, "โดนเป้าที่ล็อก");
  assert.deepEqual(hurt(clear, 2), [1]);
});

for (const role of ["archer", "mage"] as const) test(`G3.14 ${role} ยิงที่ว่าง (ไม่ส่งเป้า): โดนตัวแรกที่ลูกบินผ่าน${role === "mage" ? " และแตกโดนตัวข้าง" : " ตัวเดียว"} · ตัวหลังแนวไม่โดน`, async () => {
  // แนวยิงไปทางขวา: ตัว 1 อยู่ไกล ตัว 2 อยู่หน้าสุด ตัว 3 ชิดตัว 2 นอกแนว ตัว 4 อยู่ข้างหลังผู้ยิง
  const room = await pathRoom([{ x: 1420, y: 800 }, { x: 1200, y: 800 }, { x: 1200, y: 862 }, { x: 850, y: 800 }]);
  const p = await ranged(room, `key-air-${role}`, role);
  await shoot(room, p, { x: 1700, y: 800 });
  fly(room);
  await until(() => monsterHits(p).length > 0, "โดนตัวหน้า");
  assert.deepEqual(hurt(room, 4), role === "mage" ? [2, 3] : [2]);
  assert.equal(monsterHits(p)[0]!.targetId, "slime-2");
});

test("G3.14 ยิงที่ว่างไม่มีมอนในแนว: ไม่โดนใคร · มีของบังระหว่างทาง: ไม่ทะลุ", async () => {
  const room = await pathRoom([{ x: 1300, y: 930 }]);
  const p = await ranged(room, "key-air-miss", "archer");
  await shoot(room, p, { x: 1700, y: 800 });
  fly(room);
  assert.deepEqual(hurt(room, 1), []);
  const sight = { ...emptyCollisionWorld(FIRST_MAP.width, FIRST_MAP.height), circles: [{ x: 1130, y: 800, r: 60 }] };
  const { room: walled } = await makeRoom(colyseus, { slimes: [{ x: 1250, y: 800 }], spawn: SPAWN, sight });
  slime(walled, 1).state.hp = 1000;
  const q = await ranged(walled, "key-air-wall", "archer");
  await shoot(walled, q, { x: 1700, y: 800 });
  fly(walled);
  assert.deepEqual(hurt(walled, 1), []);
});

// (G3.10) ชุด BREAK เดิม (monster-break.test.ts) ใช้ shieldSplitPct 100 · ที่นี่ใช้ค่าเริ่ม
const breakRoom = () => makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1050, y: 800 }, monsterBreak: true });

test("G3.10 ระหว่างมีโล่ ดาเมจลงโล่ 65% ลงเลือด 35% พร้อมกัน", async () => {
  assert.equal(SHIELD_FLOW.splitPct, 65);
  const { room } = await breakRoom();
  const a = await join(colyseus, room, "key-split", "A");
  const m = slime(room, 1);
  await basic(room, a, "slime-1", m.state);
  room.advance(200);
  await until(() => a.hits.length === 1, "ได้ผลโดน");
  assert.deepEqual([m.state.shield, m.state.hp], [42 - 12, 120 - 6], "18 = โล่ 12 + เลือด 6");
  assert.deepEqual([a.hits[0]!.damage, a.hits[0]!.absorbed, a.hits[0]!.broke], [18, 12, false]);
});

test("G3.10 โล่แตกแล้ว: หายสตัน 5 วินาที โล่กลับมาเต็มในทีเดียว", async () => {
  const { room } = await breakRoom();
  const a = await join(colyseus, room, "key-refill", "A");
  const m = slime(room, 1);
  m.state.shield = 10;
  await basic(room, a, "slime-1", m.state);
  room.advance(200);
  await until(() => a.hits.length === 1, "ได้ผลโดน");
  assert.equal(a.hits[0]!.broke, true);
  const back = m.state.stunUntil + SHIELD_FLOW.refillAfterStunMs;
  while (room.now + 50 < back) {
    room.advance(50);
    assert.equal(m.state.shield, 0, "ยังไม่ถึงเวลา");
  }
  room.advance(100);
  assert.deepEqual([m.state.shield, m.state.shieldMax], [42, 42]);
});

test("G3.10 ตีเบาระหว่างมอนง้างท่า ไม่ยกเลิกท่า (ไม่โล่แตก ไม่มีท่าขัด)", async () => {
  const { room } = await breakRoom();
  const a = await join(colyseus, room, "key-windup", "A");
  const m = slime(room, 1);
  m.state.shield = m.state.shieldMax = 200;
  await basic(room, a, "slime-1", m.state);
  room.advance(200);
  await until(() => monsterHits(a).length === 1, "ตีแรกให้มอนหันมาสู้");
  // รอท่าใหม่ที่เพิ่งเริ่ม (ชนถึงที่ 330 ms) แล้วตีเบาทันที ฮิตโดนที่ 105 ms ระหว่างง้าง
  const fresh = () => m.attack && (m.attack as { resolvesAt: number }).resolvesAt - room.now >= 250;
  for (let t = 0; t < 4000 && !fresh(); t += 10) room.advance(10);
  const attack = m.attack;
  assert.ok(attack && fresh(), "มอนเริ่มท่าโจมตี");
  const me = room.state.players.get(a.sessionId)!;
  const hp = me.hp;
  await basic(room, a, "slime-1", m.state);
  room.advance(150);
  await until(() => monsterHits(a).length === 2, "ฮิตเบาโดนระหว่างง้าง");
  assert.equal(monsterHits(a).at(-1)!.interrupted, undefined);
  assert.equal(m.attack, attack, "ท่าเดิมยังค้างอยู่");
  room.advance(400);
  assert.ok(me.hp < hp, "ท่ามอนโดนผู้เล่นจริง");
});
