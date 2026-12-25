// (G6.93 เจ้าของสั่ง 25 ธ.ค. 2026) ทุกแมพยกเว้นทุ่งใบอ่อน: ตีตัวหนึ่งตัวใกล้ๆ มาช่วย (ไม่เกิน 3 ไม่เรียกต่อ) และมอนเข้าตีก่อนเมื่อเข้าใกล้
// ห้องทดสอบใช้สไลม์วางเองกับค่ากลาง (monsterPack) · ห้องป่าจริงตรวจว่าค่าของแมพถูกใช้ และประตูกับจุดเกิดปลอดภัย
import { test, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { ARRIVAL_GUARD_MS, C2S, FIRST_MAP } from "@upclass/shared";
import { HOLLOWWOOD_01, MAP_LAYOUTS, MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { PACK_DEFAULT, PACK_HAVEN, packRuleFor } from "@upclass/shared/data/monster-pack.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { compileCollision } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { configureFieldRoom, resetFieldRoomConfig, type FieldRoomConfig } from "../../src/rooms/config.ts";
import { HollowwoodRoom, type FieldRoom } from "../../src/rooms/FieldRoom.ts";
import type { MonsterBrain } from "../../src/rooms/monsters.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, type TestPlayer } from "./helpers.ts";

let colyseus: ColyseusTestServer;
before(async () => {
  const app = createServer(createMemoryServices());
  app.define("pack-forest", HollowwoodRoom);
  colyseus = await bootFreePort(app);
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
/** ฝูงแน่น 6 ตัว ห่างกัน 110 px (ตัวกลาง + 5 รอบ) */
const PACK = [C, ...[0, 60, 120, 180, 240].map((deg) => ({ x: C.x + 110 * Math.cos((deg * Math.PI) / 180), y: C.y + 110 * Math.sin((deg * Math.PI) / 180) }))];

async function packRoom(slimes: P[], opts: Partial<FieldRoomConfig> = {}) {
  const { room } = await makeRoom(colyseus, { slimes, spawn: { x: C.x, y: C.y - 600 }, monsterPack: PACK_DEFAULT, ...opts });
  const m = slimes.map((_, i) => room.monster(`slime-${i + 1}`)!);
  for (const b of m) (b as any).idleUntil = Infinity; // ไม่เดินเล่น ระยะในเทสต์คงที่
  return { room, m };
}
const state = (room: FieldRoom, p: TestPlayer) => room.state.players.get(p.sessionId)!;
const put = (room: FieldRoom, p: TestPlayer, to: P) => void Object.assign(state(room, p), { x: to.x, y: to.y });
const hit = (room: FieldRoom, p: TestPlayer, m: MonsterBrain, dealt = 1) => m.onDamaged(state(room, p).id, p.sessionId, dealt, state(room, p), 0);
const after3 = (list: MonsterBrain[], sid: string) => list.filter((b) => b.targetSession === sid).length;

test("ค่าต่อแมพ: ทุ่งใบอ่อนไม่มีกติกานี้ แมพอื่นทุกแมพใช้ 180 / 260 / 3", () => {
  assert.equal(packRuleFor(FIRST_MAP.id), null);
  assert.deepEqual(PACK_DEFAULT, { aggroRadius: 180, helpRadius: 260, maxHelpers: 3, maxAggro: 2 }); // (G6.92) เพดานเข้าตีก่อน: monster-pack-cap.test.ts
  for (const id of [...Object.keys(MAP_LAYOUTS), "hollowwood-01", "amber-root-01"]) if (id !== FIRST_MAP.id && id !== "forest-stairs-01") assert.deepEqual(packRuleFor(id), PACK_DEFAULT, id);
  // (G6.94) บันไดป่าต่างแค่เพดานเข้าตีก่อน (monster-pack-cap.test.ts)
  assert.deepEqual(packRuleFor("forest-stairs-01"), { ...PACK_DEFAULT, maxAggro: 1 });
});

test("ทุ่งใบอ่อนเหมือนเดิม: ยืนชิดฝูงไม่ถูกตี ตีตัวหนึ่งตัวอื่นไม่ยุ่ง", async () => {
  const { room, m } = await packRoom(PACK, { monsterPack: undefined });
  assert.ok(m.every((b) => b.pack === undefined));
  const a = await join(colyseus, room, "pack-meadow", "A");
  put(room, a, { x: C.x + 40, y: C.y });
  room.advance(4000);
  assert.deepEqual([after3(m, a.sessionId), state(room, a).hp], [0, state(room, a).maxHp]);
  hit(room, a, m[0]!);
  room.advance(1000);
  assert.deepEqual(m.map((b) => b.targetSession), [a.sessionId, null, null, null, null, null]);
});

test("ตีตัวหนึ่ง: ตัวที่ใกล้ที่สุด 3 ตัวใน 260 px มาช่วย · ตีตัวที่มาช่วยไม่เรียกต่อ · ตัวไกลไม่มา", async () => {
  // เรียงแถว ห่างกัน 110 (0..4) และตัวสุดท้ายไกล 700
  const row = [0, 110, 220, 330, 440, 1140].map((dx) => ({ x: C.x + dx, y: C.y }));
  const { room, m } = await packRoom(row);
  const a = await join(colyseus, room, "pack-help", "A");
  put(room, a, { x: C.x - 300, y: C.y });
  hit(room, a, m[1]!); // 0 (110) 2 (110) 3 (220) มา · 4 ห่าง 330 ไม่มา
  assert.deepEqual(m.map((b) => b.targetSession !== null), [true, true, true, true, false, false]);
  for (const b of [m[0]!, m[2]!, m[3]!, m[1]!]) hit(room, a, b);
  assert.deepEqual(m.map((b) => b.targetSession !== null), [true, true, true, true, false, false], "ตัวที่มาช่วยไม่เรียกต่อ และตัวแรกเรียกครั้งเดียว");
});

test("ฝูงแน่น 6 ตัว ท่าหมู่โดนหลายตัวพร้อมกัน: ตัวช่วยรวมกันไม่เกิน 3 ต่อผู้เล่น", async () => {
  const { room, m } = await packRoom([...PACK, { x: C.x + 200, y: C.y + 100 }, { x: C.x - 200, y: C.y + 60 }]);
  const a = await join(colyseus, room, "pack-cleave", "A");
  put(room, a, { x: C.x, y: C.y - 300 });
  hit(room, a, m[0]!);
  hit(room, a, m[1]!);
  hit(room, a, m[2]!);
  const helpers = m.filter((b) => b.helpingAgainst(a.sessionId)).length;
  assert.equal(helpers, 3);
  assert.ok(after3(m, a.sessionId) <= 6);
});

test("ตีด้วยท่าจริงจากไกล: ทางเดียวกับ hitMonster เรียกเพื่อน", async () => {
  const { room, m } = await packRoom([C, { x: C.x + 110, y: C.y }]);
  const a = await join(colyseus, room, "pack-swing", "A");
  put(room, a, { x: C.x - 60, y: C.y });
  m[1]!.pack = m[0]!.pack = { ...m[0]!.pack!, aggroRadius: 0 }; // เฉพาะการช่วยกัน
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: C.x, aimY: C.y });
  for (let i = 0; i < 20 && m[0]!.targetSession === null; i++) room.advance(50);
  assert.deepEqual(m.map((b) => b.targetSession), [a.sessionId, a.sessionId]);
  assert.equal(m[1]!.helpingAgainst(a.sessionId), true);
});

test("เข้าตีก่อนใน 180 px · ไกลกว่านั้นไม่ · มีกำแพงคั่นไม่ · ช่วงกันโดนตอนมาถึงไม่", async () => {
  const wall = compileCollision({ ...MEADOW_01, props: [{ id: "w", x: C.x + 90, y: C.y, flip: false }], defs: { w: { id: "w", label: "w", colliders: [{ shape: "rect", dx: 0, dy: 0, w: 20, h: 600 }], height: 10 } } } as never);
  const { room, m } = await packRoom([C], { collision: wall, arrivalGuardMs: ARRIVAL_GUARD_MS });
  const a = await join(colyseus, room, "pack-first", "A");
  put(room, a, { x: C.x - 120, y: C.y });
  room.advance(2000);
  assert.equal(m[0]!.targetSession, null, "ยังไม่เริ่มเล่น");
  put(room, a, { x: C.x - 185, y: C.y });
  await sendAndWait(room, a, C2S.arrived, {});
  room.advance(500);
  assert.equal(m[0]!.targetSession, null, "185 px");
  put(room, a, { x: C.x + 150, y: C.y });
  room.advance(500);
  assert.equal(m[0]!.targetSession, null, "หลังกำแพง");
  put(room, a, { x: C.x - 170, y: C.y });
  room.advance(100);
  assert.equal(m[0]!.targetSession, a.sessionId);
  room.advance(4000);
  assert.ok(state(room, a).hp < state(room, a).maxHp, "โดนตีทั้งที่ไม่ได้ตีก่อน");
});

/** (G6.100) ทำให้มอนในห้องทดสอบเป็นตัวเดี่ยว (ค่าเดียวกับ looseDef ของแมพจริง) */
const loosen = (b: MonsterBrain) => void ((b as unknown as { def: MonsterBrain["def"] }).def = { ...b.def, loose: true });

test("(G6.100) ตัวเดี่ยวไม่ตีก่อน: ยืนห่าง 100 px 3 วินาทีไม่ถูกเล็ง · มอนในฝูงที่ระยะเท่ากันเข้าตี · ตีตัวเดี่ยวแล้วสู้กลับ", async () => {
  const { room, m } = await packRoom([C, { x: C.x + 1200, y: C.y }]);
  loosen(m[0]!);
  const a = await join(colyseus, room, "loose-calm", "A");
  put(room, a, { x: C.x - 100, y: C.y });
  room.advance(3000);
  assert.equal(m[0]!.targetSession, null);
  put(room, a, { x: C.x + 1200 - 100, y: C.y });
  room.advance(200);
  assert.equal(m[1]!.targetSession, a.sessionId, "ตัวในฝูงยังตีก่อน 180 px");
  put(room, a, { x: C.x - 100, y: C.y });
  hit(room, a, m[0]!);
  assert.equal(m[0]!.targetSession, a.sessionId);
});

test("(G6.100) ตีตัวเดี่ยวไม่เรียกฝูงข้างๆ · ตีฝูงแล้วตัวเดี่ยวใน 260 px ไม่มาช่วย", async () => {
  // สองแถวห่างกัน 1500 px: แถวบนตัวแรกเป็นตัวเดี่ยว แถวล่างตัวกลางเป็นตัวเดี่ยว
  const row = (y: number) => [0, 110, 220].map((dx) => ({ x: C.x + dx, y }));
  const { room, m } = await packRoom([...row(C.y), ...row(C.y + 1500)]);
  loosen(m[0]!);
  loosen(m[4]!);
  const a = await join(colyseus, room, "loose-hit", "A");
  put(room, a, { x: C.x - 300, y: C.y });
  hit(room, a, m[0]!);
  assert.deepEqual(m.slice(0, 3).map((b) => b.targetSession !== null), [true, false, false], "ตัวเดี่ยวไม่เรียกใคร");
  const b = await join(colyseus, room, "loose-help", "B");
  put(room, b, { x: C.x - 300, y: C.y + 1500 });
  hit(room, b, m[3]!);
  assert.deepEqual(m.slice(3).map((x) => x.targetSession !== null), [true, false, true], "ตัวเดี่ยวห่าง 110 ไม่มา ตัวในฝูงห่าง 220 มา");
  assert.equal(m[4]!.joinFight(b.sessionId), false);
});

test("ตัวที่มาช่วยใช้ระยะเลิกไล่เดิม: เกิน leash เดินกลับบ้าน ระหว่างกลับเรียกไม่มา ถึงบ้านแล้วช่วยได้อีก", async () => {
  const { room, m } = await packRoom([C, { x: C.x + 110, y: C.y }], { slimeGiveUpReset: null });
  const a = await join(colyseus, room, "pack-leash", "A");
  const far = { x: C.x + 110 + SLIME_LEAF.leashRadius + 40, y: C.y };
  put(room, a, { x: far.x + 200, y: C.y });
  hit(room, a, m[0]!);
  const helper = m[1]!;
  assert.equal(helper.targetSession, a.sessionId);
  Object.assign(helper.state, far);
  room.advance(50);
  assert.equal(helper.targetSession, null, "เกินเขต เลิกไล่");
  assert.equal(helper.joinFight(a.sessionId), false, "กำลังเดินกลับ");
  Object.assign(helper.state, { x: C.x + 110, y: C.y });
  room.advance(50);
  assert.equal(helper.joinFight(a.sessionId), true);
  helper.die(room.now);
  assert.equal(helper.joinFight(a.sessionId), false, "ตายแล้วมาไม่ได้");
});

test("ประตู: ยืนในวงไม่ถูกตีก่อน · หนีเข้ามาแล้วตัวที่ไม่เคยโดนตีเลิกไล่ ตัวที่โดนตีสู้ต่อ", async () => {
  const gate = MEADOW_01.links!.find((l) => l.id === "cave")!;
  const near = [{ x: gate.x + 110, y: gate.y }, { x: gate.x + 110, y: gate.y + 110 }];
  const { room, m } = await packRoom(near);
  const a = await join(colyseus, room, "pack-gate", "A");
  put(room, a, gate);
  room.advance(3000);
  assert.equal(after3(m, a.sessionId), 0);
  const outside = { x: gate.x + 110 + gate.radius + PACK_HAVEN.gateMargin, y: gate.y + 60 };
  const safeOut = Math.hypot(outside.x - gate.arrive.x, outside.y - gate.arrive.y) > PACK_HAVEN.arriveRadius && Math.hypot(outside.x - MEADOW_01.spawn.x, outside.y - MEADOW_01.spawn.y) > MEADOW_01.spawn.clearRadius;
  assert.ok(safeOut, "จุดนอกเขตพัก");
  put(room, a, outside);
  hit(room, a, m[0]!);
  assert.deepEqual([m[0]!.targetSession, m[1]!.helpingAgainst(a.sessionId)], [a.sessionId, true]);
  put(room, a, gate);
  room.advance(50);
  assert.deepEqual(m.map((x) => x.targetSession), [a.sessionId, null]);
});

test("ป่าโพรงไม้จริง: มอนทุกตัวใช้ค่าของแมพ · จุดเกิดและประตูทุกบานยืน 5 วินาทีไม่ถูกเล็ง · เดินเข้าหามอนถูกตีก่อน", async (t) => {
  configureFieldRoom({ manualClock: { t: 1_000_000 }, arrivalGuardMs: 0, random: () => 0.1 });
  const room = (await colyseus.createRoom("pack-forest", {})) as unknown as FieldRoom;
  const brains = [...room.state.monsters.keys()].map((id) => room.monster(id)!);
  assert.ok(brains.length > 50 && brains.every((b) => b.pack?.aggroRadius === PACK_DEFAULT.aggroRadius));
  // แมพป่าอาจปิดสวิตช์ในชุดทดสอบ: วางตัวละครในห้องตรงๆ ผ่านทะเบียนของห้อง
  const me = { id: "p", x: 0, y: 0 };
  const seen = { me, on: true };
  Object.assign(room, {
    targetablePlayer: (sid: string) => (seen.on && sid === "s" ? me : undefined),
    targetablePlayers: () => (seen.on ? [["s", me]] : []),
    resolveMonsterAttack: () => {},
  });
  const calm: P[] = [HOLLOWWOOD_01.spawn, ...HOLLOWWOOD_01.links!.flatMap((l) => [{ x: l.x, y: l.y }, l.arrive])];
  for (const spot of calm) {
    Object.assign(me, { x: spot.x, y: spot.y });
    room.advance(5000);
    assert.equal(brains.filter((b) => b.targetSession !== null).length, 0, `ถูกเล็งที่ ${spot.x},${spot.y}`);
  }
  const beside = (b: MonsterBrain) => ({ x: b.state.x + 60, y: b.state.y });
  // (G6.100) ตัวเดี่ยวและคู่ (def.loose) ของแมพจริงอยู่ในห้องด้วย และไม่ตีก่อน: เหยื่อเป็นตัวในฝูง
  assert.ok(brains.some((b) => b.def.loose) && brains.some((b) => !b.def.loose));
  const prey = brains.find((b) => !b.def.loose && b.pack!.reaches(b.state, beside(b)) && !b.pack!.inHaven(beside(b)))!;
  Object.assign(me, beside(prey));
  room.advance(200);
  assert.ok(brains.some((b) => b.targetSession === "s"));
  t.diagnostic(`เล็ง ${brains.filter((b) => b.targetSession === "s").length} ตัว`);
});
