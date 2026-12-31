// (G5.13–G5.16 แชมป์ 15 ธ.ค. 2026) 5 สกิล Warrior รอบทดสอบในห้องแมพจริง · ค่าทดลอง ยังไม่อนุมัติ
// ตัวสุ่ม 0.1 ไม่ติดคริติคอล · Warrior Lv.1 ดาเมจ = ค่าตามระดับ (แทง 68 กระแทก 50 ผ่า 105) · สไลม์ HP 120 รัศมี 22 · BREAK ปิด (ค่าเริ่ม)
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type PartyInvitesEvent, type PartySnapshot } from "@upclass/shared";
import { buildCollisionGrid, emptyCollisionWorld, isBlocked, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";
import { lineOfSight } from "@upclass/shared/rules/skill-area.ts";
import { guardedDamage, warriorGuardBuff, warriorSkillDamage } from "@upclass/shared/data/warrior.ts";
import { SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { GROUP_HITS } from "@upclass/shared/data/group-combat.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { configureFieldRoom, currentFieldRoomConfig, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { MEADOW_WATER } from "../../src/rooms/monsters.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { join, joinReady, makeRoom, newRequestId, sendAndWait, sleep, until, type TestPlayer } from "./helpers.ts";

let colyseus: ColyseusTestServer;

before(async () => {
  colyseus = await bootFreePort(createServer(createMemoryServices()));
});
afterEach(async () => {
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
});

const SPAWN = { x: 1000, y: 800 };

/** แมพเปล่ากับกำแพงสี่เหลี่ยม (x0 y0 x1 y1) */
function walls(...rects: { x0: number; y0: number; x1: number; y1: number }[]): CollisionWorld {
  const base = { width: 4000, height: 3000, circles: [], rects };
  return { ...base, grid: buildCollisionGrid(base) };
}

async function setup(slimes: Point[], extra: { collision?: CollisionWorld; sight?: CollisionWorld } = {}) {
  return makeRoom(colyseus, { slimes, spawn: SPAWN, ...extra });
}

/** ตั้งระดับสกิลที่เรียนแล้ว (ข้ามการลงแต้ม · ระบบลงแต้มทดสอบแยกใน growth) */
function learn(room: FieldRoom, p: TestPlayer, ranks: Record<string, number>) {
  const rt = (room as any).runtimes.get(p.sessionId);
  for (const [id, n] of Object.entries(ranks)) rt.growth.record.skillsLearned[id] = n;
}
const mpOf = (room: FieldRoom, p: TestPlayer): number => (room as any).runtimes.get(p.sessionId).growth.mp;
const playerOf = (room: FieldRoom, p: TestPlayer) => room.state.players.get(p.sessionId)!;
const slime = (room: FieldRoom, n: number) => room.monster(`slime-${n}`)!;
/** ดาเมจของสกิลที่ระดับ rank จากตารางจริง (ตัวเลขของตารางตรวจใน shared/test/rules/warrior-skills.test.ts) */
const dmg = (id: string, rank = 1) => warriorSkillDamage(`warrior.${id}`, rank);

function cast(room: FieldRoom, p: TestPlayer, skillId: string, aim: Point, requestId = newRequestId()) {
  return sendAndWait(room, p, C2S.attack, { requestId, kind: "skill", skillId, aimX: aim.x, aimY: aim.y });
}
function advanceUntil(room: FieldRoom, cond: () => boolean, label: string, maxMs = 5000) {
  for (let t = 0; t < maxMs && !cond(); t += 50) room.advance(50);
  assert.ok(cond(), `ไม่ถึง: ${label}`);
}

test("ยังไม่เรียน (ระดับ 0): ดาบกวาด แทงพุ่ง กระแทกโล่ (G5.92) ผ่าหนัก ตั้งโล่ คำราม ถูกปฏิเสธ not-learned ไม่หักมานา · เรียนแล้วใช้ได้", async () => {
  const { room } = await setup([{ x: 1200, y: 800 }]);
  const a = await join(colyseus, room, "key-learn-a", "A");
  const mp = mpOf(room, a);
  const none = ["warrior.skill1", "warrior.thrust", "warrior.bash", "warrior.cleave", "warrior.guard", "warrior.rally"];
  for (const id of none) await cast(room, a, id, { x: 1200, y: 800 });
  await until(() => a.rejected.length === none.length, "ปฏิเสธครบทุกท่า");
  assert.deepEqual(a.rejected.map((r) => r.reason), none.map(() => "not-learned"));
  assert.equal(mpOf(room, a), mp, "ไม่หักมานา");
  assert.equal(a.actions.length, 0);
  learn(room, a, { "warrior.cleave": 1 });
  await cast(room, a, "warrior.cleave", { x: 1200, y: 800 });
  await until(() => a.actions.length === 1, "เรียนแล้วใช้ได้");
  assert.equal(mpOf(room, a), mp - 16, "ผ่าหนักใช้ 16 MP");
});

test("ผ่าหนัก: วงรีรอบตัว r320 × 0.62 ตัวใกล้สุดเต็ม ตัวอื่น 50% · นอกวงไม่โดน · คูลดาวน์ 7 วินาที · ส่งคำขอซ้ำไม่ตีซ้ำ · สองจอเห็นตรงกัน", async () => {
  const { room } = await setup([
    { x: 1150, y: 800 }, // 1 ใกล้สุด
    { x: 1000, y: 960 }, // 2 แนวตั้ง 160 / 0.62 = 258 ในวง
    { x: 1000, y: 1100 }, // 3 แนวตั้ง 300 / 0.62 = 484 นอกวง
    { x: 1450, y: 800 }, // 4 แนวนอน 450 นอกวง
  ]);
  const a = await joinReady(colyseus, room, "key-cleave-a", "A");
  const b = await joinReady(colyseus, room, "key-cleave-b", "B");
  learn(room, a, { "warrior.cleave": 1 });
  const low = dmg("cleave") - 10; // ตัวใกล้สุดเลือดน้อยกว่าดาเมจ: ต้องตายและดาเมจไม่เกินเลือดที่เหลือ
  slime(room, 1).state.hp = low;
  const rid = newRequestId();
  await cast(room, a, "warrior.cleave", { x: 1150, y: 800 }, rid);
  await cast(room, a, "warrior.cleave", { x: 1150, y: 800 }, rid); // ส่งซ้ำรหัสเดิม
  await until(() => a.actions.length === 1 && b.actions.length === 1, "ประกาศท่า");
  const act = a.actions[0]!;
  assert.equal(act.moveId, "warrior.cleave");
  assert.deepEqual(act.area, { shape: "ellipse", x: 1000, y: 800, radius: 320, yScale: 0.62 });
  assert.equal(act.resolvesAt - act.startedAt, 696);
  room.advance(650);
  assert.equal(slime(room, 1).state.hp, low, "ยังไม่ถึง 696");
  room.advance(100);
  // (G3.9) ตัวข้างของผ่าหนัก GROUP_HITS.melee.sidePct เท่าตีปกติ (เดิม 50%)
  const side = Math.round(dmg("cleave") * GROUP_HITS.melee.sidePct / 100);
  assert.deepEqual([1, 2, 3, 4].map((n) => slime(room, n).state.hp), [0, 120 - side, 120, 120]);
  await until(() => a.hits.length === 2 && b.hits.length === 2, "ทั้งสองจอได้ผลโดน 2");
  const view = (hs: TestPlayer["hits"]) => hs.map((h) => [h.targetId, h.damage, h.side ?? false, h.killed]);
  assert.deepEqual(view(a.hits), [["slime-1", low, false, true], ["slime-2", side, true, false]]);
  assert.deepEqual(view(b.hits), view(a.hits), "สองจอเห็นตรงกัน");
  await sleep(50);
  assert.equal(a.hits.length, 2, "ส่งซ้ำไม่ตีซ้ำ");

  room.advance(700); // ท่าจบ 1239 คูลดาวน์ยังไม่ครบ
  await cast(room, a, "warrior.cleave", { x: 1000, y: 960 });
  await until(() => a.rejected.length === 1, "คูลดาวน์");
  assert.equal(a.rejected[0]!.reason, "cooldown");
  room.advance(5700);
  await cast(room, a, "warrior.cleave", { x: 1000, y: 960 });
  await until(() => a.actions.filter((e) => e.moveId === "warrior.cleave").length === 2, "ครบ 7 วินาทีใช้ได้อีก");
});

test("ผ่าหนัก: มอนหลังกำแพงไม่โดน (ตรวจแนวสายตา) ฝั่งเดียวกันโดน", async () => {
  const { room } = await setup([{ x: 1200, y: 800 }, { x: 850, y: 800 }], { collision: walls({ x0: 1090, y0: 600, x1: 1110, y1: 1000 }) });
  const a = await joinReady(colyseus, room, "key-wall-a", "A");
  learn(room, a, { "warrior.cleave": 1 });
  await cast(room, a, "warrior.cleave", { x: 850, y: 800 });
  room.advance(750);
  assert.equal(slime(room, 1).state.hp, 120, "หลังกำแพง");
  assert.ok(slime(room, 2).state.hp < 120, "ฝั่งเดียวกัน");
});

test("กระแทกโล่: วงหน้าตัว 50 · ข้างหลังไม่โดน · ขัดท่าทุบที่ง้าง (ไม่มีดาเมจ) · กระเด็น 40 · สตัน 1150 · ระดับ 2 = 58", async () => {
  const { room } = await setup([{ x: 1050, y: 800 }, { x: 900, y: 800 }]);
  const a = await joinReady(colyseus, room, "key-bash-a", "A");
  const front = slime(room, 1);
  front.attackCount = 2; // ท่าถัดไปเป็นท่าทุบ (เตือน 800)
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1050, aimY: 800 });
  room.advance(250);
  assert.equal(front.state.mode, "windup", "โดนแล้วเริ่มง้างท่าทุบ");
  const startX = front.state.x;
  const slam = front.attack!;
  const mp = mpOf(room, a);
  await cast(room, a, "warrior.bash", { x: front.state.x, y: 800 });
  assert.equal(mpOf(room, a), mp - 10, "กระแทกโล่ใช้ 10 MP");
  await until(() => a.actions.some((e) => e.moveId === "warrior.bash"), "ประกาศกระแทกโล่");
  const act = a.actions.find((e) => e.moveId === "warrior.bash")!;
  assert.equal(act.area?.shape, "circle");
  room.advance(350);
  assert.ok(room.now < slam.resolvesAt, "กระแทกก่อนท่าทุบลง");
  assert.equal(front.state.hp, 120 - 18 - dmg("bash"));
  assert.equal(front.attack, null, "ท่าทุบถูกขัด");
  assert.equal(front.state.mode, "stunned");
  assert.equal(slime(room, 2).state.hp, 120, "ข้างหลังไม่โดน");
  room.advance(400);
  assert.ok(Math.abs(front.state.x - (startX + 40)) < 1, `กระเด็น 40 (${startX.toFixed(1)} → ${front.state.x.toFixed(1)})`);
  room.advance(Math.max(0, slam.resolvesAt - room.now) + 100);
  assert.equal(playerOf(room, a).hp, 100, "ท่าที่ถูกขัดไม่มีดาเมจ");
  await until(() => a.hits.some((h) => h.interrupted), "ผลโดนบอกว่าขัดท่า");
  const hit = a.hits.find((h) => h.interrupted)!;
  assert.deepEqual([hit.damage, Math.round(hit.knockback!.toX - startX), hit.stunUntil! - act.startedAt], [dmg("bash"), 40, 302 + 1150]);

  room.advance(6000);
  learn(room, a, { "warrior.bash": 2 });
  const hp = (front.state.hp = 120); // เลือดเต็ม จะได้เห็นดาเมจระดับ 2 ทั้งก้อน
  await cast(room, a, "warrior.bash", { x: front.state.x, y: front.state.y });
  room.advance(350);
  assert.equal(hp - front.state.hp, dmg("bash", 2), "ดาเมจระดับ 2");
});

test("กระแทกโล่: กระเด็นหยุดที่กำแพง ไม่ทะลุ", async () => {
  const { room } = await setup([{ x: 1080, y: 800 }], { collision: walls({ x0: 1160, y0: 600, x1: 1180, y1: 1000 }) });
  const a = await joinReady(colyseus, room, "key-bashwall-a", "A");
  await cast(room, a, "warrior.bash", { x: 1080, y: 800 });
  room.advance(800);
  const m = slime(room, 1).state;
  assert.ok(m.x <= 1160 - 22 + 0.5, `หยุดก่อนกำแพง (x ${m.x.toFixed(1)})`);
  assert.ok(m.x > 1100, "ยังกระเด็นออกไป");
});

// (G5.16 V108 · เจ้าของขอ 16 ธ.ค.) ตั้งโล่ = บัฟ DEF ทุกทิศ · สไลม์ชน 6 → 6 × 100 ÷ 110 = 5 · ค่าทดลอง ยังไม่อนุมัติ
test("ตั้งโล่ระดับ 1 (V108): บัฟ DEF +10% เปิดที่ 432 นาน 8 วินาที ทุกทิศ · กดซ้ำติดคูลดาวน์ไม่สะสม · ตีปกติไม่ล้าง · หมดแล้วดาเมจเต็ม", async () => {
  const { room } = await setup([{ x: 1060, y: 800 }]);
  const a = await joinReady(colyseus, room, "key-guard-a", "A");
  const b = await joinReady(colyseus, room, "key-guard-b", "B");
  learn(room, a, { "warrior.guard": 1 });
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1060, aimY: 800 });
  room.advance(300);
  const mp = mpOf(room, a);
  await cast(room, a, "warrior.guard", { x: 800, y: 800 }); // หันหลังให้สไลม์: ไม่ต้องหัน
  const castAt = room.now;
  assert.equal(mpOf(room, a), mp - 10, "ตั้งโล่ใช้ 10 MP");
  room.advance(400);
  assert.equal(playerOf(room, a).guardUntil, 0, "ยังไม่ถึง 432");
  room.advance(50);
  assert.deepEqual([playerOf(room, a).guardUntil, playerOf(room, a).guardDefPct], [castAt + 432 + 8000, 10]);
  advanceUntil(room, () => playerOf(room, a).hp < 100, "สไลม์ชนผู้เล่น (จากข้างหลัง)");
  await until(() => a.hits.some((h) => h.targetKind === "player") && b.hits.some((h) => h.targetKind === "player"), "ผลโดนผู้เล่นทั้งสองจอ");
  const hit = a.hits.find((h) => h.targetKind === "player")!;
  assert.deepEqual([hit.damage, hit.guarded], [guardedDamage(6, 10), true], "ข้างหลังก็ลด: 6 × 100 ÷ 110 = 5");
  assert.equal(hit.damage, 5);
  assert.deepEqual(b.hits.find((h) => h.targetKind === "player")!.damage, 5, "อีกจอเห็นเท่ากัน");

  // กดซ้ำระหว่างบัฟ: ติดคูลดาวน์ ไม่หักมานา บัฟเดิมไม่ยืด ไม่สะสม
  const until0 = playerOf(room, a).guardUntil;
  const mp1 = mpOf(room, a);
  await cast(room, a, "warrior.guard", { x: 1060, y: 800 });
  await until(() => a.rejected.length === 1, "กดซ้ำถูกปฏิเสธ");
  assert.equal(a.rejected[0]!.reason, "cooldown");
  assert.deepEqual([playerOf(room, a).guardUntil, playerOf(room, a).guardDefPct, mpOf(room, a) <= mp1], [until0, 10, true]);
  // ตีปกติไม่ล้างบัฟ (V108)
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1060, aimY: 800 });
  room.advance(100);
  assert.equal(playerOf(room, a).guardUntil, until0, "ตีปกติแล้วบัฟยังอยู่");

  // ครบ 8 วินาที: บัฟหาย ดาเมจเต็ม
  while (room.now < until0) room.advance(50);
  room.advance(50);
  assert.deepEqual([playerOf(room, a).guardUntil, playerOf(room, a).guardDefPct], [0, 0]);
  // วัดจากสถานะเซิร์ฟเวอร์ (ผลโดนระหว่างบัฟอาจยังส่งไม่ถึงตอนนี้)
  const hp = playerOf(room, a).hp;
  advanceUntil(room, () => playerOf(room, a).hp < hp, "สไลม์ชนอีกครั้งหลังบัฟหมด");
  const hpAfter = playerOf(room, a).hp;
  await until(() => a.hits.some((h) => h.targetKind === "player" && h.hpAfter === hpAfter), "ผลโดนหลังบัฟหมด");
  const after = a.hits.find((h) => h.targetKind === "player" && h.hpAfter === hpAfter)!;
  // ท่าที่ 3 ของสไลม์คือท่าทุบ (หนักกว่าชน 6) · ไม่มีบัฟ = ดาเมจเต็มตามท่า ไม่ลด
  assert.deepEqual([after.damage, after.guarded ?? false], [hp - hpAfter, false]);
  assert.ok([6, 14].includes(after.damage), `ดาเมจเต็มตามท่า ชน 6 หรือทุบ 14 (${after.damage})`);
});

test("ตั้งโล่ระดับ 5 (V108): DEF +30% นาน 10 วินาที · ยังอยู่หลัง 9 วินาที (ระดับ 1 หมดที่ 8)", async () => {
  const { room } = await setup([{ x: 1060, y: 800 }]);
  const a = await joinReady(colyseus, room, "key-guard5-a", "A");
  learn(room, a, { "warrior.guard": 5 });
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1060, aimY: 800 });
  room.advance(300);
  await cast(room, a, "warrior.guard", { x: 1060, y: 800 });
  const castAt = room.now;
  room.advance(450);
  assert.deepEqual([playerOf(room, a).guardUntil, playerOf(room, a).guardDefPct], [castAt + 432 + 10000, 30]);
  advanceUntil(room, () => playerOf(room, a).hp < 100, "สไลม์ชนผู้เล่น");
  await until(() => a.hits.some((h) => h.targetKind === "player"), "ผลโดนผู้เล่น");
  assert.equal(a.hits.find((h) => h.targetKind === "player")!.damage, guardedDamage(6, 30), "6 × 100 ÷ 130 = 4.6 → 5");
  while (room.now < castAt + 432 + 9000) room.advance(50);
  assert.equal(playerOf(room, a).guardDefPct, 30, "9 วินาทียังมีบัฟ");
});

test("คำรามท้ารบ: มอนในวงรี r485 × 0.68 หันมาไล่ผู้ใช้ 4 วินาที · นอกวงไม่สน · ไม่มีดาเมจ", async () => {
  const { room } = await setup([{ x: 1400, y: 800 }, { x: 1000, y: 1180 }]);
  const a = await joinReady(colyseus, room, "key-rally-a", "A");
  learn(room, a, { "warrior.rally": 1 });
  const mp = mpOf(room, a);
  await cast(room, a, "warrior.rally", { x: 1400, y: 800 });
  const castAt = room.now;
  room.advance(400);
  const inside = slime(room, 1);
  const outside = slime(room, 2);
  assert.equal(inside.state.tauntBy, a.sessionId);
  assert.equal(inside.state.tauntUntil, castAt + 373 + 4000);
  assert.equal(outside.state.tauntUntil, 0, "แนวตั้ง 380 / 0.68 = 559 นอกวง");
  assert.deepEqual([inside.state.hp, outside.state.hp], [120, 120]);
  assert.equal(mpOf(room, a), mp - 14);
  const before = inside.state.x;
  room.advance(1000);
  assert.equal(inside.state.mode, "chase");
  assert.ok(inside.state.x < before - 40, "เดินเข้าหาผู้ใช้");
  assert.notEqual(outside.state.mode, "chase");
  room.advance(4000);
  assert.equal(inside.state.tauntUntil, 0, "หมดเวลาเรียก");
});

test("แทงเปิดทาง: พุ่ง 360 ตามทางเล็ง โดนตัวในทางกว้าง 100 ตัวละครั้ง · นอกทางและข้างหลังไม่โดน · ใช้ 12 MP คูลดาวน์ 5 วินาที", async () => {
  const { room } = await setup([
    { x: 1150, y: 800 },
    { x: 1300, y: 830 },
    { x: 1300, y: 900 }, // ห่างเส้นกลาง 100 นอกทาง
    { x: 850, y: 800 }, // ข้างหลัง
  ]);
  const a = await joinReady(colyseus, room, "key-thrust-a", "A");
  const b = await joinReady(colyseus, room, "key-thrust-b", "B");
  const mp = mpOf(room, a);
  await cast(room, a, "warrior.thrust", { x: 1500, y: 800 });
  assert.equal(mpOf(room, a), mp - 12, "แทงเปิดทางใช้ 12 MP");
  await until(() => b.actions.some((e) => e.moveId === "warrior.thrust"), "อีกจอเห็นท่า");
  const act = b.actions.find((e) => e.moveId === "warrior.thrust")!;
  assert.deepEqual(act.path, { x: 1000, y: 800, toX: 1360, toY: 800, fromAt: act.startedAt + 264, toAt: act.startedAt + 454 });
  room.advance(200);
  assert.deepEqual([playerOf(room, a).x, playerOf(room, a).y], [1000, 800], "ยืนง้างก่อน 264");
  room.advance(300);
  assert.ok(Math.abs(playerOf(room, a).x - 1360) < 0.01, `ถึงปลายทาง (x ${playerOf(room, a).x})`);
  assert.deepEqual([1, 2, 3, 4].map((n) => slime(room, n).state.hp), [120 - dmg("thrust"), 120 - dmg("thrust"), 120, 120]);
  room.advance(400);
  await until(() => a.hits.length === 2 && b.hits.length === 2, "ผลโดน 2 ทั้งสองจอ");
  assert.deepEqual(a.hits.map((h) => h.targetId).sort(), ["slime-1", "slime-2"], "ตัวละครั้งเดียว");
  assert.deepEqual(b.hits.map((h) => [h.targetId, h.damage]), a.hits.map((h) => [h.targetId, h.damage]));
  await cast(room, a, "warrior.thrust", { x: 1500, y: 800 });
  await until(() => a.rejected.length === 1, "คูลดาวน์");
  assert.equal(a.rejected[0]!.reason, "cooldown");
});

test("แทงเปิดทาง: ชนกำแพงหยุด ไม่ทะลุ มอนหลังกำแพงไม่โดน", async () => {
  const { room } = await setup([{ x: 1300, y: 800 }], { collision: walls({ x0: 1200, y0: 600, x1: 1220, y1: 1000 }) });
  const a = await joinReady(colyseus, room, "key-thrustwall-a", "A");
  await cast(room, a, "warrior.thrust", { x: 1500, y: 800 });
  await until(() => a.actions.length === 1, "ประกาศท่า");
  const path = a.actions[0]!.path!;
  assert.ok(path.toX <= 1200 - 16 + 0.01 && path.toX >= 1176, `ทางพุ่งหยุดก่อนกำแพง (${path.toX})`);
  room.advance(900);
  assert.ok(playerOf(room, a).x <= 1184.01, "ตัวไม่ทะลุกำแพง");
  assert.equal(slime(room, 1).state.hp, 120);
});

test("แนวสายตาของสกิล: ทุ่งใบอ่อนตัดน้ำออก (ลำธารไม่บัง) ของแข็งยังบัง · ทดสอบที่ใส่ collision เองได้ sight เดียวกัน", () => {
  resetFieldRoomConfig();
  const cfg = currentFieldRoomConfig();
  const count = (w: CollisionWorld) => w.rects.length + w.circles.length;
  assert.equal(count(cfg.sight), count(cfg.collision) - count(MEADOW_WATER), "sight = ขอบชนทั้งหมดลบชิ้นน้ำ");
  // หาแถวที่ยืนได้ทั้งสองฝั่งลำธาร: เส้นข้ามน้ำ ขอบชนเดินบัง แต่สายตาไม่บัง
  const r = PLAYER.bodyRadius;
  const across = MEADOW_WATER.rects
    .map((w) => ({ a: { x: w.x0 - r - 4, y: (w.y0 + w.y1) / 2 }, b: { x: w.x1 + r + 4, y: (w.y0 + w.y1) / 2 } }))
    .filter(({ a, b }) => !isBlocked(cfg.collision, a.x, a.y, r) && !isBlocked(cfg.collision, b.x, b.y, r) && !lineOfSight(cfg.collision, a, b));
  assert.ok(across.length > 0, "มีจุดยืนสองฝั่งน้ำ");
  for (const { a, b } of across) assert.ok(lineOfSight(cfg.sight, a, b), `มองข้ามน้ำได้ (${a.x.toFixed(0)}, ${a.y.toFixed(0)})`);
  configureFieldRoom({ collision: emptyCollisionWorld(1000, 1000) });
  assert.equal(currentFieldRoomConfig().sight, currentFieldRoomConfig().collision);
  resetFieldRoomConfig();
});

test("ผ่าหนักฟาดข้ามน้ำได้ (น้ำไม่บังสายตา) · แทงเปิดทางยังหยุดที่ริมน้ำ (น้ำกันเดิน)", async () => {
  const water = walls({ x0: 1100, y0: 600, x1: 1160, y1: 1000 });
  const { room } = await setup([{ x: 1220, y: 800 }], { collision: water, sight: emptyCollisionWorld(4000, 3000) });
  const a = await joinReady(colyseus, room, "key-water-a", "A");
  learn(room, a, { "warrior.cleave": 1 });
  await cast(room, a, "warrior.cleave", { x: 1220, y: 800 });
  room.advance(750);
  assert.equal(slime(room, 1).state.hp, Math.max(0, 120 - dmg("cleave")), "โดนข้ามน้ำเต็มดาเมจ");
  room.advance(600);
  await cast(room, a, "warrior.thrust", { x: 1500, y: 800 });
  await until(() => a.actions.some((e) => e.moveId === "warrior.thrust"), "ประกาศแทง");
  const path = a.actions.find((e) => e.moveId === "warrior.thrust")!.path!;
  assert.ok(path.toX <= 1100 - PLAYER.bodyRadius + 0.01, `แทงหยุดริมน้ำ (${path.toX})`);
});

test("G4.15 พายุคมดาบใช้มานาหนเดียว โดนสามจังหวะและไม่โจมตีนอกวง", async () => {
  const { room } = await setup([{ x: 1120, y: 800 }, { x: 1650, y: 800 }]);
  const a = await joinReady(colyseus, room, "storm-player", "Storm");
  await cast(room, a, "warrior.storm", SPAWN);
  await until(() => a.rejected.length === 1, "ยังไม่ได้เรียน");
  assert.equal(a.rejected[0]!.reason, "not-learned");
  learn(room, a, { "warrior.storm": 1 });
  const mp = mpOf(room, a);
  await cast(room, a, "warrior.storm", SPAWN);
  assert.equal(mpOf(room, a), mp - SKILL_BY_ID.get("warrior.storm")!.mpCost);
  room.advance(1000);
  await until(() => a.hits.filter(h => h.targetKind === "monster").length === 3, "สามจังหวะ");
  assert.deepEqual(a.hits.filter(h => h.targetKind === "monster").map(h => [h.targetId,h.hitIndex,h.damage]),
    [0, 1, 2].map(i => ["slime-1", i, dmg("storm")]));
  assert.equal(slime(room, 2).state.hp, 120);
});

test("G4.15 โล่สะเทือนปฐพีเพิ่มความเสียหายครั้งต่อไปบนเป้าหมายเดิม", async () => {
  const { room } = await setup([{ x: 1130, y: 800 }]);
  const a = await joinReady(colyseus, room, "quake-player", "Quake");
  learn(room, a, { "warrior.quake": 1 });
  await cast(room, a, "warrior.quake", SPAWN);
  room.advance(1000);
  assert.equal(slime(room, 1).state.hp, 120 - dmg("quake"));
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1130, aimY: 800 });
  room.advance(150);
  assert.equal(slime(room, 1).state.hp, 120 - dmg("quake") - 20, "ตีปกติ 18 บนเกราะร้าว = 20");
});

test("G4.15 ธงชัยเพิ่มดาเมจให้เจ้าของ ไม่ให้คนที่อยู่นอกปาร์ตี้ และหมดอายุเอง", async () => {
  const { room } = await setup([{ x: 1100, y: 800 }]);
  const a = await joinReady(colyseus, room, "banner-player", "Banner");
  const b = await joinReady(colyseus, room, "other-player", "Other");
  const ally = await joinReady(colyseus, room, "banner-ally", "Ally");
  const invites: PartyInvitesEvent[] = [];
  const snapshots: PartySnapshot[] = [];
  ally.sdk.onMessage(S2C.partyInvites, (m: PartyInvitesEvent) => invites.push(m));
  a.sdk.onMessage(S2C.party, (m: PartySnapshot) => snapshots.push(m));
  await sendAndWait(room, a, C2S.partyInvite, { requestId: newRequestId(), targetName: "Ally" });
  await until(() => invites.at(-1)?.invites.length === 1, "เพื่อนได้รับคำเชิญ");
  const invite = invites.at(-1)!.invites[0]!;
  await sendAndWait(room, ally, C2S.partyAnswer, {
    requestId: newRequestId(), inviteId: invite.inviteId, accept: true, rulesVersion: invite.rules.version,
  });
  await until(() => snapshots.at(-1)?.party?.members.length === 2, "มีสมาชิกสองคน");
  learn(room, a, { "warrior.valor": 1 });
  await cast(room, a, "warrior.valor", SPAWN);
  room.advance(1100);
  assert.equal(slime(room, 1).state.hp, 120);
  const runtime = (p: TestPlayer) => (room as any).runtimes.get(p.sessionId);
  assert.equal(runtime(a).banners.size, 1);
  assert.equal(runtime(b).banners.size, 0);
  assert.deepEqual(runtime(ally).banners, runtime(a).banners);
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1100, aimY: 800 });
  room.advance(150);
  assert.equal(slime(room, 1).state.hp, 101);
  advanceUntil(room, () => runtime(a).banners.size === 0, "ธงหมดอายุ", 11000);
});

test("G4.15 คมสายฟ้าชิ่งเฉพาะการตีปกติครั้งที่สาม", async () => {
  // (G3.9) ตัวที่สองอยู่นอกวงดาบของตีปกติ (ไม่โดนตีหมู่) แต่ห่างตัวหลักไม่เกิน 200 (คมสายฟ้าชิ่งถึง)
  const { room } = await setup([{ x: 1100, y: 800 }, { x: 1150, y: 960 }]);
  const a = await joinReady(colyseus, room, "edge-player", "Edge");
  learn(room, a, { "warrior.edge": 1 });
  for (let i = 0; i < 3; i++) {
    await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1100, aimY: 800, targetId: "slime-1" });
    room.advance(450);
    if (i < 2) assert.equal(slime(room, 2).state.hp, 120);
  }
  assert.equal(slime(room, 2).state.hp, 120 - dmg("edge"));
});

const seat414 = (room: FieldRoom, p: TestPlayer) => (room as any).runtimes.get(p.sessionId);
function sturdy(room: FieldRoom, i = 1) {
  const m = slime(room, i);
  m.state.hp = m.state.maxHp = 1000;
  return m;
}
function incoming(room: FieldRoom, a: TestPlayer, amount: number) {
  const before = playerOf(room, a).hp;
  (room as any).hitPlayer(a.sessionId, seat414(room, a), { actionId: newRequestId() }, amount, SPAWN);
  return before - playerOf(room, a).hp;
}

test("G4.14 thrust reaches 432, returns 4 MP only once across ticks", async () => {
  const { room } = await setup([70, 145, 290, 420].map(x => ({x: 1000 + x, y: 800})));
  const a = await joinReady(colyseus, room, "bonus-thrust", "A");
  learn(room, a, { "warrior.thrust": 10 });
  const mp = mpOf(room, a);
  await cast(room, a, "warrior.thrust", { x: 1500, y: 800 });
  room.advance(500);
  assert.equal(playerOf(room, a).x, 1432);
  assert.equal(mpOf(room, a), mp - skillMpCost("warrior.thrust", 10) + 4 + 1); // +1 natural regeneration
  assert.ok(slime(room, 4).state.hp < slime(room, 4).state.maxHp / 2, "the one at 420 is hit");
});

test("G4.14 cleave applies execute below 30% and 90% secondary damage at rank 5+ (G3.9: base side is 70%)", async () => {
  const { room } = await setup([{ x: 1100, y: 800 }, { x: 1200, y: 800 }]);
  const a = await joinReady(colyseus, room, "bonus-cleave", "A");
  learn(room, a, { "warrior.cleave": 10 });
  const main = sturdy(room), side = sturdy(room, 2);
  main.state.maxHp = side.state.maxHp = 2000;
  main.state.hp = 599;
  side.state.hp = 600;
  await cast(room, a, "warrior.cleave", main.state);
  room.advance(750);
  assert.equal(main.state.hp, 599 - Math.round(dmg("cleave", 10) * 1.25), "599 of 2000 is below 30%");
  assert.equal(side.state.hp, 600 - Math.round(dmg("cleave", 10) * 0.9), "exactly 30% gets no execute bonus");
});

test("G4.14 storm fourth contact and larger radius, quake stun and extended fracture", async () => {
  const { room } = await setup([{ x: 1180, y: 800 }]);
  const a = await joinReady(colyseus, room, "bonus-storm", "A");
  learn(room, a, { "warrior.storm": 10, "warrior.quake": 10 });
  const m = sturdy(room);
  await cast(room, a, "warrior.storm", SPAWN);
  room.advance(1200);
  assert.equal(m.state.hp, 1000 - 3 * dmg("storm", 10));
  room.advance(200);
  assert.equal(m.state.hp, 1000 - 4 * dmg("storm", 10));
  const at = room.now + 472;
  await cast(room, a, "warrior.quake", SPAWN);
  room.advance(500);
  assert.equal(m.state.stunUntil, at + 1000);
  assert.equal((room as any).fractured.get(m).until, at + 6000);
});

test("G4.14 extra wave every third sweep, no extra cost", async () => {
  const { room } = await setup([{ x: 1100, y: 800 }]);
  const a = await joinReady(colyseus, room, "bonus-sweep", "A");
  const m = sturdy(room), sweep = dmg("skill1", 10);
  learn(room, a, { "warrior.skill1": 10 });
  for (let n = 1; n <= 3; n++) {
    m.state.x = 1100;
    const mp = mpOf(room, a);
    await cast(room, a, "warrior.skill1", m.state);
    assert.equal(mpOf(room, a), mp - skillMpCost("warrior.skill1", 10));
    room.advance(550);
    assert.equal(m.state.hp, 1000 - n * sweep - (n === 3 ? Math.round(sweep * 0.8) : 0));
    room.advance(800);
  }
});

test("G4.14 edge hits two other targets on second basic hit", async () => {
  // (G3.9) ตัวที่ 2 3 อยู่นอกวงดาบของตีปกติ (ไม่โดนตีหมู่) แต่ห่างตัวหลักไม่เกิน 200
  const { room } = await setup([{x:1100,y:800},{x:1150,y:960},{x:1050,y:980}]);
  const a = await joinReady(colyseus, room, "bonus-edge", "A");
  learn(room, a, { "warrior.edge": 10 });
  for (let n = 0; n < 2; n++) {
    await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1100, aimY: 800 });
    room.advance(350);
    for (const i of [2,3]) assert.equal(slime(room, i).state.hp, n ? 120 - dmg("edge", 10) : 120);
  }
});

test("G4.14 guard, pace and steadfast transition on expiry and clear on death", async () => {
  const { room } = await setup([]);
  const a = await joinReady(colyseus, room, "bonus-guard", "A");
  learn(room, a, { "warrior.guard": 10, "warrior.pace": 10, "warrior.steadfast": 10 });
  const p = playerOf(room, a);
  await cast(room, a, "warrior.guard", SPAWN);
  room.advance(500);
  const buff = warriorGuardBuff(10); // (G5.111) ระดับ 6–10 ได้เพิ่มจริง: 40% 15 วินาที
  assert.equal(p.guardDefPct, buff.defPct);
  const end = p.guardUntil;
  room.advance(buff.durationMs);
  assert.equal(p.paceUntil, end + 4000);
  assert.equal(incoming(room, a, 20), 18);
  room.advance(2000);
  assert.equal(incoming(room, a, 20), 20);
  incoming(room, a, 2000);
  assert.equal(p.paceUntil, 0);
});

test("G4.14 rally shield absorbs at most 5% and heart raises DEF only under threshold", async () => {
  const { room } = await setup([{x:1400, y:800}]);
  const a = await joinReady(colyseus, room, "bonus-rally", "A");
  learn(room, a, { "warrior.rally": 10, "warrior.heart": 10 });
  const p = playerOf(room,a);
  await cast(room, a, "warrior.rally", SPAWN);
  room.advance(450);
  assert.equal((slime(room,1) as any).tauntSpeed,1.2);
  assert.equal(p.rallyShield, 5);
  assert.equal(incoming(room, a, 10), 5);
  assert.equal(p.rallyShield, 0);
  p.hp = 45;
  assert.equal(incoming(room, a, 22), 22);
  assert.equal(incoming(room, a, 22), 20);
});

test("G4.14 3 seconds rest grants HP and MP, later ticks remain 5s apart", async () => {
  const { room } = await setup([]);
  const a = await joinReady(colyseus, room, "bonus-breath", "A");
  learn(room, a, { "warrior.breather": 10 });
  const p = playerOf(room,a), rt = seat414(room,a);
  rt.growth.mp = 0;
  p.hp = 50;
  room.advance(2950);
  const hp = p.hp, mp = rt.growth.mp;
  room.advance(100);
  assert.ok(p.hp >= hp + 6);
  assert.ok(rt.growth.mp > mp);
  const last = rt.lastBreath;
  room.advance(4000);
  assert.equal(rt.lastBreath, last);
  room.advance(1000);
  assert.equal(rt.lastBreath, last + 5000);
});

test("G4.14 triple kill counted per cast, hunt bonus only once for four kills", async () => {
  const { room } = await setup([1100,1150,1200,1250].map(x => ({x,y:800})));
  const a = await joinReady(colyseus, room, "bonus-hunt", "A");
  learn(room, a, { "warrior.quake": 10, "warrior.hunt": 10 });
  const p = playerOf(room,a), rt = seat414(room,a);
  rt.growth.mp = 30;
  p.hp = 40;
  rt.lastDamagedAt = room.now;
  await cast(room, a, "warrior.quake", SPAWN);
  room.advance(500);
  assert.equal(p.hp, 41);
  assert.equal(rt.growth.mp, 30 - skillMpCost("warrior.quake", 10) + 11 * 4 + 2 + 1);
});

test("G4.14 bash refund and two riposte charges lasting 7s", async () => {
  const { room } = await setup([{ x: 1050, y: 800 }]);
  const a = await joinReady(colyseus, room, "bonus-bash", "A");
  learn(room, a, { "warrior.bash": 10, "warrior.riposte": 10 });
  const front = sturdy(room);
  front.attackCount = 2;
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1050, aimY: 800 });
  room.advance(250);
  const rt = seat414(room, a);
  const at = room.now + 302, mp = mpOf(room, a);
  await cast(room, a, "warrior.bash", front.state);
  room.advance(400);
  assert.equal(rt.counterUntil, at + 7000);
  assert.equal(rt.counters, 2);
  assert.equal(mpOf(room, a), mp - skillMpCost("warrior.bash", 10) + 5);
  room.advance(450);
  for (const left of [1,0]) {
    front.state.x = 1080;
    await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1080, aimY: 800 });
    room.advance(350);
    assert.equal(rt.counters,left);
  }
});

for (const rank of [4, 5, 9, 10]) {
  test("G4.14 valor radius and duration at rank " + rank, async () => {
    const { room } = await setup([]);
    const a = await joinReady(colyseus, room, "bonus-valor-" + rank, "A");
    learn(room, a, { "warrior.valor": rank });
    const at = room.now;
    await cast(room, a, "warrior.valor", SPAWN);
    room.advance(500);
    await until(() => a.actions.length > 0, "ธงชัย");
    const area = a.actions[0]!.area;
    assert.ok(area?.shape === "ellipse");
    assert.equal(area.radius, rank < 5 ? 485 : 606.25);
    const rt = seat414(room, a);
    assert.equal(rt.banners.get(rt.playerId).until, at + 435 + (rank === 10 ? 15000 : 10000));
  });
}

test("Bash slides toward the selected target before nearest, hits on arrival once and spends MP once", async()=>{
  const {room}=await setup([{x:1070,y:800},{x:1240,y:800}]);
  const a=await joinReady(colyseus,room,"bash-selected","A");
  const requestId=newRequestId(),mp=mpOf(room,a);
  const message={kind:"skill",skillId:"warrior.bash",requestId,targetId:"slime-2",aimX:0,aimY:0};
  await sendAndWait(room,a,C2S.attack,message);
  await sendAndWait(room,a,C2S.attack,message);
  await until(()=>a.actions.some(e=>e.moveId==="warrior.bash"));
  const e=a.actions.find(e=>e.moveId==="warrior.bash")!;
  assert.equal(e.targetId,"slime-2");
  assert.equal(e.path!.toX,1118);
  assert.equal(e.path!.toY,800);
  assert.equal(e.path!.fromAt-e.startedAt,116);
  assert.equal(e.path!.toAt,e.resolvesAt);
  assert.equal(mpOf(room,a),mp-10);
  room.advance(100);
  assert.equal(playerOf(room,a).x,1000);
  room.advance(200);
  assert.equal(a.hits.filter(h=>h.actionId===e.actionId).length,0);
  room.advance(50);
  await until(()=>a.hits.some(h=>h.actionId===e.actionId));
  assert.equal(playerOf(room,a).x,1118);
  const hits=a.hits.filter(h=>h.actionId===e.actionId);
  assert.deepEqual(hits.map(h=>h.targetId),["slime-2"]);
  assert.equal(hits[0]!.damage,dmg("bash"));
  assert.ok(hits[0]!.stunUntil!>e.resolvesAt);
});

for(const [i,[dx,dy]] of [[240,0],[-240,0],[0,240],[0,-240]].entries()){
 test("Bash chooses the nearest visible target and slides in cardinal direction "+i,async()=>{
  const {room}=await setup([{x:1000+dx!,y:800+dy!}]);
  const a=await joinReady(colyseus,room,"bash-heading-"+i,"A");
  await cast(room,a,"warrior.bash",{x:0,y:0});
  await until(()=>a.actions.some(e=>e.moveId==="warrior.bash"));
  const e=a.actions.find(e=>e.moveId==="warrior.bash")!,p=e.path!;
  assert.equal(e.targetId,"slime-1");
  assert.ok(Math.abs(Math.hypot(p.toX-p.x,p.toY-p.y)-118)<.01);
  room.advance(350);
  await until(()=>a.hits.some(h=>h.actionId===e.actionId));
  assert.equal(a.hits.filter(h=>h.actionId===e.actionId).length,1);
  assert.equal(a.hits.find(h=>h.actionId===e.actionId)!.damage,dmg("bash"));
 });
}

test("Bash stays in place for a close target and falls back when a supplied target is missing",async()=>{
 const {room}=await setup([{x:1050,y:800}]);
 const a=await joinReady(colyseus,room,"bash-close","A");
 await sendAndWait(room,a,C2S.attack,{kind:"skill",skillId:"warrior.bash",requestId:newRequestId(),targetId:"gone",aimX:0,aimY:0});
 await until(()=>a.actions.some(e=>e.moveId==="warrior.bash"));
 const e=a.actions.find(e=>e.moveId==="warrior.bash")!;
 assert.equal(e.targetId,"slime-1");
 assert.equal(e.path!.toX,e.path!.x);
 assert.equal(e.path!.toY,e.path!.y);
 room.advance(350);
 await until(()=>a.hits.some(h=>h.actionId===e.actionId));
 assert.equal(a.hits.find(h=>h.actionId===e.actionId)!.damage,dmg("bash"));
});

test("Bash slide stops before a wall and never damages or stuns a target behind it",async()=>{
 const wall=walls({x0:1080,x1:1100,y0:600,y1:1000});
 const {room}=await setup([{x:1240,y:800}],{collision:wall,sight:wall});
 const a=await joinReady(colyseus,room,"bash-slide-wall","A");
 await cast(room,a,"warrior.bash",{x:1500,y:800});
 await until(()=>a.actions.some(e=>e.moveId==="warrior.bash"));
 const e=a.actions.find(e=>e.moveId==="warrior.bash")!;
 assert.equal(e.targetId,undefined);
 assert.ok(e.path!.toX<=1080-PLAYER.bodyRadius);
 room.advance(500);
 assert.equal(playerOf(room,a).x,e.path!.toX);
 assert.equal(a.hits.filter(h=>h.actionId===e.actionId).length,0);
 assert.equal(slime(room,1).state.stunUntil,0);
});
