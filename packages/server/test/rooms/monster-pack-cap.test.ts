// (G6.92 แชมป์ ทีม H 25 ธ.ค. 2026) เพดานมอนที่เข้าตีก่อนต่อคน (maxAggro ใน shared/src/data/monster-pack.ts)
// ฝูง 5 ตัวเลเวลเท่ากันนอกทุ่ง: ยืนตีด้วย AUTO + ยา 3 นาทีแล้วนักเวทตาย ยาเกินครึ่งของรายได้ (tools/farm-fair-sim.mts --pack 5,110)
// - มีมอนไล่คนนี้อยู่ครบเพดานแล้ว ตัวอื่นไม่เข้าตีก่อนเพิ่ม · ตัวที่โดนตีสู้กลับเสมอ · ตัวช่วยใช้ maxHelpers ตามเดิม
// - ตัวที่ไล่อยู่ตาย ที่ว่างคืน ตัวถัดไปเข้าตีได้ · ปิดเพดาน (0) = แบบ G6.93 เดิม ทั้งฝูงเข้าตี
import { test, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { PACK_DEFAULT, packRuleFor } from "@upclass/shared/data/monster-pack.ts";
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
const CAP = PACK_DEFAULT.maxAggro ?? 0;
/** ฝูง 6 ตัวล้อมวงรัศมี 110 รอบจุด C · ผู้เล่นยืนกลางวง ทุกตัวอยู่ในระยะเข้าตีก่อน (180) */
const RING = [0, 60, 120, 180, 240, 300].map((deg) => ({ x: C.x + 110 * Math.cos((deg * Math.PI) / 180), y: C.y + 110 * Math.sin((deg * Math.PI) / 180) }));

async function packRoom(slimes: P[], opts: Partial<FieldRoomConfig> = {}) {
  const { room } = await makeRoom(colyseus, { slimes, spawn: { x: C.x, y: C.y - 600 }, monsterPack: PACK_DEFAULT, ...opts });
  const m = slimes.map((_, i) => room.monster(`slime-${i + 1}`)!);
  for (const b of m) (b as any).idleUntil = Infinity; // ไม่เดินเล่น ระยะคงที่
  return { room, m };
}
const state = (room: FieldRoom, p: TestPlayer) => room.state.players.get(p.sessionId)!;
const put = (room: FieldRoom, p: TestPlayer, to: P) => void Object.assign(state(room, p), { x: to.x, y: to.y });
const hit = (room: FieldRoom, p: TestPlayer, m: MonsterBrain) => m.onDamaged(state(room, p).id, p.sessionId, 1, state(room, p), 0);
const on = (list: MonsterBrain[], sid: string) => list.filter((b) => b.alive && b.targetSession === sid).length;
/** เลือดเต็มตลอด: ทดสอบการเลือกเป้า ไม่ใช่การตาย */
const keepAlive = (room: FieldRoom, p: TestPlayer) => { const s = state(room, p); s.hp = s.maxHp; };

test("G6.92 ค่าของแมพ: เพดาน 2 ทุกแมพที่มีกติกาฝูง · บันไดป่า Lv 20 เพดาน 1 (G6.94) · ทุ่งใบอ่อน 5 (G6.102)", () => {
  assert.equal(CAP, 2);
  assert.equal(packRuleFor("meadow-01")!.maxAggro, 5); // (G6.102) ตีพร้อมกันไม่เกิน 2: ATTACK_TURNS_BY_MAP
  assert.equal(packRuleFor("hollowwood-01")!.maxAggro, CAP);
  assert.equal(packRuleFor("watchtower-01")!.maxAggro, CAP);
  assert.equal(packRuleFor("forest-stairs-01")!.maxAggro, 1);
});

test("G6.94 เพดาน 1: ยืนกลางฝูงเข้าตีก่อนตัวเดียว · ตีตัวอื่นยังสู้กลับ", async () => {
  const { room, m } = await packRoom(RING, { monsterPack: { ...PACK_DEFAULT, maxAggro: 1 } });
  const a = await join(colyseus, room, "pack-cap-one", "A");
  put(room, a, C);
  for (let i = 0; i < 40; i++) { room.advance(50); keepAlive(room, a); }
  assert.equal(on(m, a.sessionId), 1);
  const idle = m.find((b) => b.targetSession === null)!;
  hit(room, a, idle);
  assert.equal(idle.targetSession, a.sessionId);
});

test("G6.92 ยืนกลางฝูง 6 ตัว: เข้าตีก่อนไม่เกินเพดาน · ปิดเพดานทั้งฝูงเข้าตีแบบเดิม", async () => {
  {
    const { room, m } = await packRoom(RING);
    const a = await join(colyseus, room, "pack-cap-ring", "A");
    put(room, a, C);
    for (let i = 0; i < 40; i++) { room.advance(50); keepAlive(room, a); }
    assert.equal(on(m, a.sessionId), CAP, "ครบเพดานพอดี");
    assert.ok(m.every((b) => !b.helpingAgainst(a.sessionId)), "ยังไม่ได้ตี จึงไม่มีตัวช่วย");
  }
  resetFieldRoomConfig();
  await colyseus.cleanup();
  {
    const { room, m } = await packRoom(RING, { monsterPack: { ...PACK_DEFAULT, maxAggro: 0 } });
    const a = await join(colyseus, room, "pack-cap-off", "A");
    put(room, a, C);
    for (let i = 0; i < 40; i++) { room.advance(50); keepAlive(room, a); }
    assert.equal(on(m, a.sessionId), RING.length, "เพดาน 0 = ทั้งฝูง");
  }
});

test("G6.92 ครบเพดานแล้ว ตีตัวอื่น: ตัวนั้นสู้กลับ และตัวช่วยยังมาตาม maxHelpers", async () => {
  const { room, m } = await packRoom(RING);
  const a = await join(colyseus, room, "pack-cap-hit", "A");
  put(room, a, C);
  for (let i = 0; i < 40; i++) { room.advance(50); keepAlive(room, a); }
  const idle = m.filter((b) => b.targetSession === null);
  assert.equal(idle.length, RING.length - CAP);
  hit(room, a, idle[0]!);
  assert.equal(idle[0]!.targetSession, a.sessionId, "โดนตีแล้วสู้กลับเสมอ");
  // ตัวที่ยังว่างมาช่วยตามระยะ helpRadius (ไม่เกิน maxHelpers)
  const helpers = m.filter((b) => b.helpingAgainst(a.sessionId)).length;
  assert.ok(helpers >= 1 && helpers <= PACK_DEFAULT.maxHelpers, `ตัวช่วย ${helpers}`);
  assert.equal(on(m, a.sessionId), CAP + 1 + helpers);
});

test("G6.92 ตัวที่ไล่อยู่ตาย: ที่ว่างคืน ตัวถัดไปเข้าตีได้ · คนละคนนับแยก", async () => {
  const { room, m } = await packRoom(RING);
  const a = await join(colyseus, room, "pack-cap-free-a", "A");
  put(room, a, C);
  for (let i = 0; i < 40; i++) { room.advance(50); keepAlive(room, a); }
  const chasing = m.filter((b) => b.targetSession === a.sessionId);
  assert.equal(chasing.length, CAP);
  // ตายเงียบๆ (ไม่ผ่านการตีของผู้เล่น จึงไม่มีตัวช่วย) และไม่เกิดใหม่ระหว่างทดสอบ
  chasing[0]!.die(1e15);
  assert.equal(chasing[0]!.alive, false);
  for (let i = 0; i < 20; i++) { room.advance(50); keepAlive(room, a); }
  assert.equal(on(m, a.sessionId), CAP, "ตัวใหม่เข้ามาแทน");
  // อีกคนยืนอีกฝั่งของฝูง: เพดานนับต่อคน
  const b = await join(colyseus, room, "pack-cap-free-b", "B");
  put(room, b, { x: C.x + 60, y: C.y });
  for (let i = 0; i < 40; i++) { room.advance(50); keepAlive(room, a); keepAlive(room, b); }
  assert.ok(on(m, b.sessionId) <= CAP);
});
