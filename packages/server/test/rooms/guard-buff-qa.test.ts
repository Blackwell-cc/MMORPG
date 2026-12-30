// (G5.20 แชมป์ 16 ธ.ค. 2026) ส่วนเซิร์ฟเวอร์ของเกณฑ์ปิด G5.20 ตาม coord/warrior-guard-kit-v108.md ข้อ 2–3 ที่ทำอัตโนมัติได้
// บัฟตั้งโล่ V108 (G5.16): ต่อใหม่กลางบัฟ (ผู้สังเกตและผู้ร่าย) · ผู้เข้าห้องทีหลังเห็นบัฟที่เหลือ · กดซ้ำไม่หัก MP ซ้ำ
// · บัฟหมดเมื่อตายและไม่กลับมาหลังฟื้น · เดิน ตี Q พุ่ง ระหว่างบัฟไม่ล้างบัฟ · ทั้งสองจอเห็นสถานะเดียวกับเซิร์ฟเวอร์
// ส่วนภาพสองจอ (ตราเปิดครั้งเดียว ออร่าตามตัว ไอคอนบัฟ) อยู่ใน e2e ของ G5.19 · ตัวเลขทั้งหมด ค่าทดลอง ยังไม่อนุมัติ
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S } from "@upclass/shared";
import { guardedDamage, warriorGuardBuff, WARRIOR_GUARD } from "@upclass/shared/data/warrior.ts";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { join, makeRoom, newRequestId, sendAndWait, standUp, until, watch, type TestPlayer } from "./helpers.ts";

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
/** เปิดบัฟที่ 432 ms หลังกด (V108) · คูลดาวน์ 12 วินาทีนับจากกด */
const OPEN_MS = 432;
const GUARD_ID = "warrior.guard";
const guardMp = (rank: number) => skillMpCost(GUARD_ID, rank);

const rtOf = (room: FieldRoom, p: TestPlayer) => (room as any).runtimes.get(p.sessionId);
const mpOf = (room: FieldRoom, p: TestPlayer): number => rtOf(room, p).growth.mp;
const playerOf = (room: FieldRoom, p: TestPlayer) => room.state.players.get(p.sessionId)!;
const buffOf = (room: FieldRoom, p: TestPlayer) => [playerOf(room, p).guardUntil, playerOf(room, p).guardDefPct];
/** สถานะบัฟของผู้เล่น id ตามที่จอหนึ่งเห็น */
const seenBuff = (screen: TestPlayer, sessionId: string) => {
  const v = screen.state?.players?.get(sessionId);
  return v ? [v.guardUntil, v.guardDefPct ?? 0] : undefined;
};
const guardActions = (screen: TestPlayer) => screen.actions.filter((a: any) => a.moveId === GUARD_ID).length;

function learn(room: FieldRoom, p: TestPlayer, ranks: Record<string, number>) {
  for (const [id, n] of Object.entries(ranks)) rtOf(room, p).growth.record.skillsLearned[id] = n;
}
function cast(room: FieldRoom, p: TestPlayer, skillId: string, aim: Point, requestId = newRequestId()) {
  return sendAndWait(room, p, C2S.attack, { requestId, kind: "skill", skillId, aimX: aim.x, aimY: aim.y });
}
function advanceUntil(room: FieldRoom, cond: () => boolean, label: string, maxMs = 15000) {
  for (let t = 0; t < maxMs && !cond(); t += 50) room.advance(50);
  assert.ok(cond(), `ไม่ถึง: ${label}`);
}
/** ตั้งโล่แล้วเดินเวลาจนบัฟเปิด คืน guardUntil ที่เซิร์ฟเวอร์ตั้ง */
async function guardUp(room: FieldRoom, p: TestPlayer, rank: number, aim: Point = { x: SPAWN.x + 100, y: SPAWN.y }) {
  await cast(room, p, GUARD_ID, aim);
  const castAt = room.now;
  room.advance(OPEN_MS + 18);
  const buff = warriorGuardBuff(rank);
  assert.deepEqual(buffOf(room, p), [castAt + OPEN_MS + buff.durationMs, buff.defPct], `บัฟระดับ ${rank} เปิดแล้ว`);
  return { castAt, guardUntil: castAt + OPEN_MS + buff.durationMs };
}
/** หลุดแบบไม่ต่ออัตโนมัติ รอเซิร์ฟเวอร์เห็นว่าหลุด คืนรหัสต่อใหม่ */
async function drop(room: FieldRoom, p: TestPlayer): Promise<string> {
  const token = p.sdk.reconnectionToken;
  (p.sdk as any).reconnection.enabled = false;
  await p.sdk.leave(false);
  await until(() => room.state.players.get(p.sessionId)?.disconnected === true, "เซิร์ฟเวอร์เห็นว่าหลุด");
  return token;
}
async function reconnect(room: FieldRoom, token: string, sessionId: string): Promise<TestPlayer> {
  const back = watch(await colyseus.sdk.reconnect(token));
  assert.equal(back.sessionId, sessionId, "กลับมาด้วยรหัสห้องเดิม");
  await until(() => room.state.players.get(sessionId)?.disconnected === false, "กลับมาแล้ว");
  return back;
}

test("G5.20 ผู้สังเกตต่อใหม่กลางบัฟ และผู้เข้าห้องทีหลัง เห็นบัฟที่เหลือตามเซิร์ฟเวอร์ ไม่ได้รับท่าตั้งโล่ซ้ำ · หมดเวลาตรงกันทุกจอ", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: SPAWN });
  const a = await join(colyseus, room, "key-g520-obs-a", "A");
  const b = await join(colyseus, room, "key-g520-obs-b", "B");
  learn(room, a, { [GUARD_ID]: 5 });
  const mp0 = mpOf(room, a);
  const { guardUntil } = await guardUp(room, a, 5);
  await until(() => guardActions(b) === 1, "B เห็นท่าตั้งโล่ 1 ครั้ง");
  assert.equal(mpOf(room, a), mp0 - guardMp(5), "หัก MP ครั้งเดียว");

  const token = await drop(room, b);
  room.advance(3000);
  const back = await reconnect(room, token, b.sessionId);
  await until(() => JSON.stringify(seenBuff(back, a.sessionId)) === JSON.stringify([guardUntil, 30]), "B ที่กลับมาเห็นบัฟเดิม (เวลาสิ้นสุดและ DEF%)");
  assert.equal(guardActions(back), 0, "ต่อใหม่ไม่ได้รับท่าตั้งโล่ซ้ำ (จอไม่เล่นแสงเปิดซ้ำ)");

  // ผู้เล่นที่เข้าห้องทีหลังกลางบัฟ
  room.advance(2000);
  const c = await join(colyseus, room, "key-g520-obs-c", "C");
  await until(() => JSON.stringify(seenBuff(c, a.sessionId)) === JSON.stringify([guardUntil, 30]), "C เห็นบัฟที่เหลือ");
  assert.equal(guardActions(c), 0, "C ไม่ได้รับท่าตั้งโล่");

  // หมดเวลา: เซิร์ฟเวอร์และทุกจอเป็น 0 พร้อมกัน
  while (room.now < guardUntil) room.advance(50);
  room.advance(50);
  assert.deepEqual(buffOf(room, a), [0, 0]);
  for (const [screen, label] of [[a, "A"], [back, "B"], [c, "C"]] as const) {
    await until(() => JSON.stringify(seenBuff(screen, a.sessionId)) === "[0,0]", `${label} เห็นบัฟหมด`);
  }
});

test("G5.20 ผู้ร่ายต่อใหม่กลางบัฟ: บัฟและเวลาสิ้นสุดเดิม ไม่หัก MP ซ้ำ กดซ้ำติดคูลดาวน์ · หลุดเลยเวลาบัฟ หมดตามเวลาเซิร์ฟเวอร์", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: SPAWN });
  const a = await join(colyseus, room, "key-g520-cast-a", "A");
  const b = await join(colyseus, room, "key-g520-cast-b", "B");
  learn(room, a, { [GUARD_ID]: 1 });
  const { castAt, guardUntil } = await guardUp(room, a, 1);
  const mpAfterCast = mpOf(room, a);

  const token = await drop(room, a);
  room.advance(2000);
  assert.deepEqual(buffOf(room, a), [guardUntil, 10], "ระหว่างหลุดบัฟยังนับตามเวลาเซิร์ฟเวอร์");
  const back = await reconnect(room, token, a.sessionId);
  await until(() => JSON.stringify(seenBuff(back, a.sessionId)) === JSON.stringify([guardUntil, 10]), "จอผู้ร่ายที่กลับมาเห็นบัฟเดิม");
  assert.equal(guardActions(back), 0, "ไม่ได้รับท่าตั้งโล่ซ้ำ");
  assert.ok(mpOf(room, a) >= mpAfterCast, `ต่อใหม่ไม่หัก MP (${mpAfterCast} → ${mpOf(room, a)})`);

  // กดซ้ำหลังต่อใหม่ (ยังไม่ครบ 12 วินาทีจากกด): ติดคูลดาวน์ ไม่หัก MP บัฟเดิม
  const mp1 = mpOf(room, a);
  await cast(room, back, GUARD_ID, { x: SPAWN.x + 100, y: SPAWN.y });
  await until(() => back.rejected.length === 1, "กดซ้ำถูกปฏิเสธ");
  assert.equal(back.rejected[0]!.reason, "cooldown");
  assert.equal(mpOf(room, a), mp1, "ไม่หัก MP");
  assert.deepEqual(buffOf(room, a), [guardUntil, 10]);

  // หมดเวลา: ทั้งสองจอเห็น 0
  while (room.now < guardUntil) room.advance(50);
  room.advance(50);
  assert.deepEqual(buffOf(room, a), [0, 0]);
  await until(() => JSON.stringify(seenBuff(back, a.sessionId)) === "[0,0]", "ผู้ร่ายเห็นบัฟหมด");
  await until(() => JSON.stringify(seenBuff(b, a.sessionId)) === "[0,0]", "ผู้สังเกตเห็นบัฟหมด");

  // ครบคูลดาวน์ 12 วินาทีจากกด: ใช้ได้อีก หัก MP ครั้งเดียว
  while (room.now < castAt + WARRIOR_GUARD.cooldownMs) room.advance(50);
  room.advance(50);
  const mp2 = mpOf(room, a);
  const second = await guardUp(room, back, 1);
  assert.ok(mpOf(room, a) <= mp2 - guardMp(1) + 1, "ครั้งใหม่หัก MP ตามปกติ");

  // หลุดแล้วเลยเวลาบัฟ: เซิร์ฟเวอร์ล้างบัฟเองระหว่างหลุด กลับมาเห็น 0
  const token2 = await drop(room, back);
  while (room.now < second.guardUntil) room.advance(50);
  room.advance(50);
  assert.deepEqual(buffOf(room, a), [0, 0], "บัฟหมดระหว่างหลุด");
  const back2 = await reconnect(room, token2, a.sessionId);
  await until(() => JSON.stringify(seenBuff(back2, a.sessionId)) === "[0,0]", "กลับมาเห็นบัฟหมดแล้ว");
});

test("G5.20 ตายระหว่างบัฟ: บัฟหมดทันทีทั้งสองจอ ฟื้นแล้วไม่มีบัฟ คูลดาวน์ยังนับจากกด", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1060, y: 800 }], spawn: SPAWN });
  const a = await join(colyseus, room, "key-g520-death-a", "A");
  const b = await join(colyseus, room, "key-g520-death-b", "B");
  learn(room, a, { [GUARD_ID]: 5 });
  // ตีสไลม์ให้หันมาไล่
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1060, aimY: 800 });
  room.advance(300);
  const { castAt } = await guardUp(room, a, 5, { x: 1060, y: 800 });
  await until(() => JSON.stringify(seenBuff(b, a.sessionId)) === JSON.stringify([castAt + OPEN_MS + 10000, 30]), "B เห็นบัฟ");

  playerOf(room, a).hp = 1;
  advanceUntil(room, () => playerOf(room, a).hp <= 0, "สไลม์ชนจนล้ม (ดาเมจขั้นต่ำ 1 แม้มีบัฟ)");
  assert.ok(playerOf(room, a).downAt > 0, "ล้มตามกติกา G3.3");
  room.advance(50);
  assert.deepEqual(buffOf(room, a), [0, 0], "ตายแล้วบัฟหมด");
  await until(() => JSON.stringify(seenBuff(a, a.sessionId)) === "[0,0]", "จอผู้ร่ายเห็นบัฟหมด");
  await until(() => JSON.stringify(seenBuff(b, a.sessionId)) === "[0,0]", "จอผู้สังเกตเห็นบัฟหมด");

  // (G3.7) ไม่ฟื้นเองในทุ่งแล้ว: ลุกด้วยหยาดรุ่งอรุณ
  room.advance(3000);
  assert.equal(playerOf(room, a).hp, 0, "ยังล้มอยู่");
  standUp(room, a);
  assert.deepEqual([playerOf(room, a).hp, playerOf(room, a).downAt], [playerOf(room, a).maxHp, 0]);
  assert.deepEqual(buffOf(room, a), [0, 0], "ฟื้นแล้วไม่มีบัฟคืน");

  // คูลดาวน์นับจากกด ไม่รีเซ็ตเพราะตาย
  assert.ok(room.now < castAt + WARRIOR_GUARD.cooldownMs, "ยังอยู่ในคูลดาวน์");
  room.advance(800); // ผ่านช่วงลุก
  const mp = mpOf(room, a);
  await cast(room, a, GUARD_ID, { x: 1060, y: 800 });
  await until(() => a.rejected.some((r) => r.reason === "cooldown"), "กดหลังฟื้นในคูลดาวน์ถูกปฏิเสธ");
  assert.equal(mpOf(room, a), mp, "ไม่หัก MP");
  assert.deepEqual(buffOf(room, a), [0, 0]);
});

test("G5.20 ระหว่างบัฟ: เดิน ตีปกติ Q ผ่าหนัก และพุ่ง ไม่ล้างบัฟ · ส่งคำขอตั้งโล่เดิมซ้ำไม่หัก MP ซ้ำ · โดนจากด้านหน้าก็ลด", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1060, y: 800 }], spawn: SPAWN });
  const a = await join(colyseus, room, "key-g520-act-a", "A");
  learn(room, a, { [GUARD_ID]: 5, "warrior.cleave": 1 });
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1060, aimY: 800 });
  room.advance(300);

  const rid = newRequestId();
  const mp0 = mpOf(room, a);
  await cast(room, a, GUARD_ID, { x: 1060, y: 800 }, rid);
  await cast(room, a, GUARD_ID, { x: 1060, y: 800 }, rid); // คำขอเดิมส่งซ้ำ (เน็ตส่งซ้ำ)
  const castAt = room.now;
  room.advance(OPEN_MS + 18);
  const guardUntil = castAt + OPEN_MS + 10000;
  assert.deepEqual(buffOf(room, a), [guardUntil, 30]);
  assert.equal(mpOf(room, a), mp0 - guardMp(5), "คำขอเดิมซ้ำ หัก MP ครั้งเดียว");

  // โดนจากด้านหน้า (หันหาสไลม์) ก็ลด
  advanceUntil(room, () => playerOf(room, a).hp < 100, "สไลม์ชนจากด้านหน้า");
  await until(() => a.hits.some((h) => h.targetKind === "player"), "ผลโดนผู้เล่น");
  const hit = a.hits.find((h) => h.targetKind === "player")!;
  assert.deepEqual([hit.damage, hit.guarded], [guardedDamage(6, 30), true]);

  // เดิน
  await sendAndWait(room, a, C2S.input, { seq: 1, moveX: -1, moveY: 0 });
  room.advance(300);
  await sendAndWait(room, a, C2S.input, { seq: 2, moveX: 0, moveY: 0 });
  assert.deepEqual(buffOf(room, a), [guardUntil, 30], "เดินแล้วบัฟอยู่");
  // ตีปกติ
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1060, aimY: 800 });
  room.advance(700);
  assert.deepEqual(buffOf(room, a), [guardUntil, 30], "ตีปกติแล้วบัฟอยู่");
  // Q ผ่าหนัก
  const mpQ = mpOf(room, a);
  await cast(room, a, "warrior.cleave", { x: 1060, y: 800 });
  advanceUntil(room, () => mpOf(room, a) < mpQ, "ผ่าหนักใช้ MP (ร่ายสำเร็จ)", 2000);
  room.advance(1200);
  assert.deepEqual(buffOf(room, a), [guardUntil, 30], "ใช้ Q แล้วบัฟอยู่");
  // พุ่ง
  const x0 = playerOf(room, a).x;
  await sendAndWait(room, a, C2S.dash, { seq: 3, dirX: -1, dirY: 0 });
  room.advance(600);
  assert.ok(playerOf(room, a).x < x0 - 50, "พุ่งไปจริง");
  assert.deepEqual(buffOf(room, a), [guardUntil, 30], "พุ่งแล้วบัฟอยู่");
  assert.ok(playerOf(room, a).hp > 0);
});
