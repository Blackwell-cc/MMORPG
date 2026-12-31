// (G6.96 แชมป์ ทีม H 25 ธ.ค. 2026) ผลัดกันตีผู้เล่นเลเวลต่ำในทุ่งใบอ่อน (ATTACK_TURNS_BY_MAP ใน shared/src/data/monster-pack.ts)
// Novice Lv 1 ใช้ฟันฉับใส่ฝูงสไลม์ Lv 2–4 ทั้งฝูงโดนและสู้กลับพร้อมกัน ตาย 2 ใน 6 รอบที่ราว 8 วินาที (tools/farm-fair-sim.mts --load starter --fight slash)
// - ตีผู้เล่นคนเดียวกันได้พร้อมกันไม่เกินจำนวนตา (นับตั้งแต่ง้างจนคูลดาวน์ของท่าหมด) · ตัวอื่นยังเล็งเราและยืนรอใกล้ ๆ ไม่ใช่เลิกสู้
// - ทุกตัวได้ตาตามลำดับที่มารอ · เลเวลเกินตาราง ปิดตาราง หรือคนละคน = ไม่จำกัดแบบเดิม
import { test, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { ATTACK_TURNS_BY_MAP, attackTurnsAt, packRuleFor, type AttackTurnBand } from "@upclass/shared/data/monster-pack.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { resetFieldRoomConfig, type FieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import type { MonsterBrain } from "../../src/rooms/monsters.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, type TestPlayer } from "./helpers.ts";

let colyseus: ColyseusTestServer;
before(async () => {
  colyseus = await bootFreePort(createServer(createMemoryServices()));
});
beforeEach(() => {
  resetTransferDesk();
  resetPresence();
});
afterEach(async () => {
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(() => colyseus.shutdown());

type P = { x: number; y: number };
const C = { x: 1500, y: 900 };
const MEADOW = ATTACK_TURNS_BY_MAP["meadow-01"]!;
/** ตาของ Lv 1 ในทุ่งใบอ่อน */
const CAP = attackTurnsAt(MEADOW, 1);
/** ฝูง 5 ตัวล้อมวงรัศมี 90 รอบจุด C · ผู้เล่นยืนกลางวง */
const RING = [0, 72, 144, 216, 288].map((deg) => ({ x: C.x + 90 * Math.cos((deg * Math.PI) / 180), y: C.y + 90 * Math.sin((deg * Math.PI) / 180) }));

async function ringRoom(slimes: P[], opts: Partial<FieldRoomConfig> = {}) {
  const { room } = await makeRoom(colyseus, { slimes, spawn: { x: C.x, y: C.y - 600 }, ...opts });
  const m = slimes.map((_, i) => room.monster(`slime-${i + 1}`)!);
  for (const b of m) (b as any).idleUntil = Infinity; // ไม่เดินเล่น
  return { room, m };
}
const state = (room: FieldRoom, p: TestPlayer) => room.state.players.get(p.sessionId)!;
const put = (room: FieldRoom, p: TestPlayer, to: P) => void Object.assign(state(room, p), { x: to.x, y: to.y });
/** โดนผู้เล่นตี (เหมือนฟันฉับโดนทั้งฝูง) ไม่หักเลือดจริง */
const hit = (room: FieldRoom, p: TestPlayer, b: MonsterBrain) => b.onDamaged(state(room, p).id, p.sessionId, 1, state(room, p), 0);
/** เลือดเต็มตลอด: ทดสอบการผลัดกันตี ไม่ใช่การตาย */
const keepAlive = (room: FieldRoom, p: TestPlayer) => { const s = state(room, p); s.hp = s.maxHp; };
const windups = (list: MonsterBrain[], sid: string) => list.filter((b) => b.alive && b.attack?.targetSession === sid).length;

/** ตีทั้งวงแล้วเดินเวลา: จำนวนที่ง้างพร้อมกันมากสุด ตาที่ถือพร้อมกันมากสุด และตัวที่ได้ตีอย่างน้อยหนึ่งครั้ง */
async function fight(key: string, opts: Partial<FieldRoomConfig>, level?: number, ms = 20_000) {
  const { room, m } = await ringRoom(RING, opts);
  const a = await join(colyseus, room, key, "A");
  put(room, a, C);
  if (level !== undefined) state(room, a).level = level;
  for (const b of m) hit(room, a, b);
  let maxWindup = 0, maxHeld = 0;
  for (let t = 0; t < ms; t += 50) {
    room.advance(50);
    keepAlive(room, a);
    maxWindup = Math.max(maxWindup, windups(m, a.sessionId));
    maxHeld = Math.max(maxHeld, m.filter((b) => b.alive && b.holdsTurn(a.sessionId, room.now)).length);
  }
  return { room, m, a, maxWindup, maxHeld, struck: m.filter((b) => b.attackCount > 0).length };
}

test("G6.96 ค่าของแมพ: ทุ่งใบอ่อน Lv 1 ตีทีละตัว Lv 2–7 พร้อมกัน 2 ตัว Lv 8–9 ทีละตัว (G6.102) · Lv 10 ขึ้นไปและแมพอื่นไม่จำกัด", () => {
  assert.deepEqual(MEADOW, [{ upToLevel: 1, turns: 1 }, { upToLevel: 7, turns: 2 }, { upToLevel: 9, turns: 1 }]);
  assert.deepEqual([1, 2, 3, 7, 8, 9, 10].map((lv) => attackTurnsAt(MEADOW, lv)), [1, 2, 2, 2, 1, 1, 0]);
  for (const id of ["hollowwood-01", "forest-stairs-01", "watchtower-01", "crystal-cavern-01", "town-01"]) assert.equal(ATTACK_TURNS_BY_MAP[id], undefined, id);
  assert.equal(attackTurnsAt(undefined, 1), 0);
  // (G6.162) เพื่อนทั้งฝูงเข้ามาช่วยในทุ่งใบอ่อนด้วย ตารางนี้จึงเป็นตัวกันมือใหม่โดนรุมตีพร้อมกัน
  assert.equal(packRuleFor("meadow-01")!.maxHelpers, 4);
});

test("G6.96 Lv 1 ตีโดนทั้งฝูง 5 ตัว: ง้างทีละตัว · ที่เหลือยังเล็งเราและรออยู่ใกล้ · ทุกตัวได้ตี", async () => {
  const { room, m, a, maxWindup, maxHeld, struck } = await fight("turns-ring", {});
  assert.equal(CAP, 1);
  assert.equal(maxWindup, CAP, "ตีพร้อมกันได้ครบตาพอดี");
  assert.ok(maxHeld <= CAP, `ถือตาพร้อมกัน ${maxHeld}`);
  assert.equal(struck, RING.length, "ผลัดกันจนทุกตัวได้ตี");
  const me = state(room, a);
  for (const b of m) {
    assert.equal(b.targetSession, a.sessionId, `${b.id} ยังสู้กับเรา`);
    assert.ok(Math.hypot(b.state.x - me.x, b.state.y - me.y) <= 100, `${b.id} รออยู่ใกล้ ๆ`);
  }
});

test("G6.96 เลเวลเกินตาราง (Lv 10) หรือปิดตาราง: ทั้งฝูงตีพร้อมกันได้แบบเดิม", async () => {
  const high = await fight("turns-lv10", {}, 10, 6000);
  assert.ok(high.maxWindup > CAP, `Lv 10 ง้างพร้อมกัน ${high.maxWindup}`);
  resetFieldRoomConfig();
  await colyseus.cleanup();
  const off = await fight("turns-off", { attackTurns: null }, undefined, 6000);
  assert.ok(off.maxWindup > CAP, `ปิดตาราง ง้างพร้อมกัน ${off.maxWindup}`);
});

test("G6.96 แถวอื่นของตาราง: Lv 2 และ Lv 7 ง้างพร้อมกัน 2 · Lv 9 ทีละตัว · ผลัดกันจนครบทุกตัว", async () => {
  for (const [level, turns] of [[2, 2], [7, 2], [9, 1]] as const) {
    const r = await fight(`turns-lv${level}`, {}, level);
    assert.equal(r.maxWindup, turns, `Lv ${level}`);
    assert.ok(r.maxHeld <= turns, `Lv ${level} ถือตา ${r.maxHeld}`);
    assert.equal(r.struck, RING.length, `Lv ${level}`);
    resetFieldRoomConfig();
    await colyseus.cleanup();
  }
  // ตารางที่ห้องตั้งเอง (config) ใช้แทนค่าของแมพ
  const own: AttackTurnBand[] = [{ upToLevel: 5, turns: 4 }];
  const r = await fight("turns-own", { attackTurns: own }, 2, 8000);
  assert.equal(r.maxWindup, 4);
});

test("G6.96 ตัวที่รอแล้วโดนสตัน: ออกจากแถว ตัวถัดไปได้ตาแทน", async () => {
  const { room, m } = await ringRoom(RING.slice(0, 3));
  const a = await join(colyseus, room, "turns-stun", "A");
  put(room, a, C);
  for (const b of m) hit(room, a, b);
  // เดินจนมีตัวหนึ่งถือตา (Lv 1 = 1 ตา) และอีกตัวยืนรอ
  let waiter: MonsterBrain | undefined;
  for (let t = 0; t < 4000 && !waiter; t += 50) {
    room.advance(50);
    keepAlive(room, a);
    waiter = m.find((b) => b.waitingFor(a.sessionId) !== undefined);
  }
  assert.ok(waiter, "มีตัวยืนรอ");
  waiter!.stun(room.now + 60_000);
  assert.equal(waiter!.waitingFor(a.sessionId), undefined, "สตันแล้วออกจากแถว");
  // ตัวที่สามได้ตีโดยไม่ต้องรอตัวที่สตัน
  const third = m.find((b) => b !== waiter && b.attackCount === 0);
  let struck = third === undefined;
  for (let t = 0; t < 6000 && !struck; t += 50) {
    room.advance(50);
    keepAlive(room, a);
    struck = third!.attackCount > 0;
  }
  assert.ok(struck, "ตัวถัดไปได้ตา");
  assert.equal(waiter!.attackCount, 0, "ตัวที่สตันยังไม่ได้ตี");
});

test("G6.96 นับต่อคน: อีกคนที่มีมอนตัวเดียวโดนตีได้ทันที ทั้งที่ตาของอีกคนเต็ม", async () => {
  const { room, m } = await ringRoom([...RING.slice(0, 4), { x: C.x + 900, y: C.y }]);
  const a = await join(colyseus, room, "turns-each-a", "A");
  const b = await join(colyseus, room, "turns-each-b", "B");
  put(room, a, C);
  put(room, b, { x: C.x + 960, y: C.y });
  for (const x of m.slice(0, 4)) hit(room, a, x);
  hit(room, b, m[4]!);
  let bStruck = false;
  for (let t = 0; t < 3000; t += 50) {
    room.advance(50);
    keepAlive(room, a);
    keepAlive(room, b);
    assert.ok(windups(m.slice(0, 4), a.sessionId) <= CAP);
    if (m[4]!.attack?.targetSession === b.sessionId) bStruck = true;
  }
  assert.ok(bStruck, "มอนของอีกคนไม่ต้องรอตาของเรา");
});
