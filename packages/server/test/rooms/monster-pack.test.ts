// (G6.93 เจ้าของสั่ง 25 ธ.ค. 2026) ทุกแมพยกเว้นทุ่งใบอ่อน: ตีตัวหนึ่งตัวใกล้ๆ มาช่วย (ไม่เกิน 3 ไม่เรียกต่อ) และมอนเข้าตีก่อนเมื่อเข้าใกล้
// ห้องทดสอบใช้สไลม์วางเองกับค่ากลาง (monsterPack) · ห้องป่าจริงตรวจว่าค่าของแมพถูกใช้ และประตูกับจุดเกิดปลอดภัย
import { test, before, after, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { ARRIVAL_GUARD_MS, C2S, FIRST_MAP } from "@upclass/shared";
import { HOLLOWWOOD_01, MAP_LAYOUTS, MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { MAIN_QUEST_DATA, MAIN_QUEST_POINTS } from "@upclass/shared/data/main-quests.ts";
import { PACK_DEFAULT, PACK_HAVEN, RUSH_SPEED_CAP, packRuleFor } from "@upclass/shared/data/monster-pack.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { compileCollision } from "@upclass/shared/rules/collision.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { configureFieldRoom, resetFieldRoomConfig, type FieldRoomConfig } from "../../src/rooms/config.ts";
import { HollowwoodRoom, type FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { havensOf } from "../../src/rooms/monster-pack.ts";
import { SURVEY_POINTS } from "@upclass/shared/data/survey.ts";
import { SURVEY_PLACES } from "@upclass/shared/data/survey-places.ts";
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

/** กติกาของทุ่งใบอ่อน: (G6.157) ไม่ตามใครจนกว่าจะโดนตี · MEADOW_RULE = ค่าเดิมตอนยังเข้าตีก่อน (G6.102) ใช้ทดสอบ mercy และ rush */
const { calm: MEADOW_CALM, ...MEADOW_RULE } = packRuleFor(FIRST_MAP.id)!;

test("ค่าต่อแมพ: ทุกแมพเข้าตีก่อน 320 px ขึ้นไป (G6.102 G6.157) · ทุ่งใบอ่อนรอให้ถูกตีก่อน", () => {
  assert.deepEqual(PACK_DEFAULT, { aggroRadius: 320, helpRadius: 300, maxHelpers: 4, maxAggro: 2, sightPerLevel: 6, chasePerLevel: 8 }); // (G6.92) เพดานเข้าตีก่อน: monster-pack-cap.test.ts
  for (const id of [...Object.keys(MAP_LAYOUTS), "hollowwood-01", "amber-root-01"]) if (id !== FIRST_MAP.id && id !== "forest-stairs-01") assert.deepEqual(packRuleFor(id), PACK_DEFAULT, id);
  // (G6.94) บันไดป่าต่างแค่เพดานเข้าตีก่อน (monster-pack-cap.test.ts)
  assert.deepEqual(packRuleFor("forest-stairs-01"), { ...PACK_DEFAULT, maxAggro: 1 });
  assert.equal(MEADOW_CALM, true);
  assert.deepEqual(MEADOW_RULE, { ...PACK_DEFAULT, maxAggro: 5, rush: 2.2, mercy: { upToLevel: 9, hpPct: 40 } });
  assert.ok(RUSH_SPEED_CAP < PLAYER.walkSpeed, "มอนวิ่งเข้าหาไม่เร็วกว่าผู้เล่นเดิน หนีทันเสมอ");
});

test("(G6.157) ทุ่งใบอ่อนไม่ตามใครจนกว่าจะโดนตีก่อน · (G6.162) ตีตัวเดียว เพื่อนทั้งฝูงเข้ามาช่วย", async () => {
  const { room, m } = await packRoom(PACK, { monsterPack: undefined });
  assert.ok(m.every((b) => b.pack?.calm === true));
  const a = await join(colyseus, room, "pack-meadow", "A");
  put(room, a, { x: C.x + 40, y: C.y + 180 });
  room.advance(8000);
  assert.equal(after3(m, a.sessionId), 0, "ยืนข้างฝูงไม่มีใครตาม");
  assert.equal(state(room, a).hp, state(room, a).maxHp);
  hit(room, a, m[0]!);
  room.advance(300);
  assert.equal(after3(m, a.sessionId), 1 + PACK_DEFAULT.maxHelpers, "ตัวที่โดนตีกับเพื่อนรอบ ๆ");
  assert.ok(m.filter((x) => x !== m[0] && x.targetSession).every((x) => x.helpingAgainst(a.sessionId)));
  room.advance(6000);
  assert.ok(state(room, a).hp < state(room, a).maxHp, "ตัวที่โดนตีสู้กลับ");
});

test("(G6.102) มือใหม่ Lv 1–9 ที่ HP ต่ำกว่า 40%: ตัวที่ยังไม่โดนตีเลิกไล่และไม่เข้าตีก่อน · ตัวที่ตีเองสู้ต่อ · Lv 10 ไม่มี", async () => {
  const { room, m } = await packRoom([C, { x: C.x + 110, y: C.y }], { monsterPack: MEADOW_RULE });
  const a = await join(colyseus, room, "pack-mercy", "A");
  put(room, a, { x: C.x - 250, y: C.y });
  hit(room, a, m[1]!);
  room.advance(300);
  assert.deepEqual(m.map((b) => b.targetSession), [a.sessionId, a.sessionId]);
  const me = state(room, a);
  me.hp = Math.floor(me.maxHp * .3);
  room.advance(50);
  assert.deepEqual(m.map((b) => b.targetSession), [null, a.sessionId]);
  room.advance(1000);
  assert.equal(m[0]!.targetSession, null);
  me.level = 10; me.hp = Math.floor(me.maxHp * .3);
  room.advance(300);
  assert.equal(m[0]!.targetSession, a.sessionId, "Lv 10 เล่นเต็มกติกา");
});

test("(G6.102) เห็นผู้เล่นก่อนแล้ววิ่งเข้าหาเร็วขึ้นจนเริ่มท่าแรก · โดนตีแล้วไล่ด้วยความเร็วเดิม · เร็วไม่เกินผู้เล่น", async () => {
  const travel = async (key: string, struck: boolean) => {
    const { room, m } = await packRoom([C], { monsterPack: MEADOW_RULE });
    const a = await join(colyseus, room, key, "A");
    put(room, a, { x: C.x - 310, y: C.y });
    room.advance(50);
    assert.equal(m[0]!.targetSession, a.sessionId);
    if (struck) hit(room, a, m[0]!);
    const from = m[0]!.state.x;
    for (let i = 0; i < 20; i++) room.advance(50);
    resetFieldRoomConfig();
    const gone = from - m[0]!.state.x;
    await colyseus.cleanup();
    return gone;
  };
  const rushed = await travel("rush-first", false), plain = await travel("rush-struck", true);
  const { chaseSpeed } = SLIME_LEAF;
  assert.ok(Math.abs(rushed - Math.min(RUSH_SPEED_CAP, chaseSpeed * MEADOW_RULE.rush!)) <= 12, `วิ่ง ${rushed.toFixed(0)} px ใน 1 วินาที`);
  assert.ok(Math.abs(plain - chaseSpeed) <= 8, `ไล่ ${plain.toFixed(0)} px ใน 1 วินาที`);
});

test("(G6.102) หุ่นซ้อม (มอนที่ไม่มีท่าโจมตี) ไม่ไล่ใครแม้แมพมีกติกาเข้าตีก่อน", async () => {
  const { room, m } = await packRoom([C]);
  Object.defineProperty(m[0]!, "nextAttack", { get: () => undefined });
  const a = await join(colyseus, room, "pack-dummy", "A");
  put(room, a, { x: C.x - 80, y: C.y });
  room.advance(3000);
  assert.deepEqual([m[0]!.targetSession, state(room, a).hp], [null, state(room, a).maxHp]);
});

test("(G6.102) จุดคุยเควสในทุ่งเป็นเขตพัก: ยืนอ่านที่ป้ายเก่าไม่ถูกตี", () => {
  const talk = Object.values(MAIN_QUEST_POINTS).filter((q) => q.mapId === MEADOW_01.id);
  assert.ok(talk.length > 0);
  const havens = havensOf(MEADOW_01);
  for (const q of talk) assert.ok(havens.some((h) => Math.hypot(h.x - q.x, h.y - q.y) + 60 <= h.r), q.id);
  const surveys = SURVEY_POINTS.filter((p) => p.mapId === HOLLOWWOOD_01.id).length;
  assert.equal(havensOf(HOLLOWWOOD_01).length, 1 + 2 * HOLLOWWOOD_01.links!.length + surveys, "แมพอื่นมีเฉพาะจุดสำรวจ");
});

test("(G10.76 G10.95) จุดสำรวจหลังล่าเป็นเขตพักเฉพาะจุดที่ย้ายออกจากฝูงแล้ว: ไม่มีวงปลอดภัยกลางฝูงให้ยืนตีฟรี", () => {
  const spots = MAIN_QUEST_DATA.filter((q) => q.episode > 6 && q.objectives.some((o) => o.kind === "kill"))
    .flatMap((q) => q.objectives.flatMap((o) => (typeof o.target === "string" ? [MAIN_QUEST_POINTS[o.target]!] : [])));
  assert.equal(spots.length, 81);
  for (const p of spots) {
    const havens = havensOf({ id: p.mapId, spawn: { x: -9999, y: -9999, clearRadius: 0 }, links: [] });
    assert.equal(havens.some((h) => Math.hypot(h.x - p.x, h.y - p.y) <= h.r), !!SURVEY_PLACES[p.id], p.id);
  }
});

test("ตีตัวหนึ่ง: ตัวที่อยู่ใน 300 px มาช่วย · ตีตัวที่มาช่วยไม่เรียกต่อ · ตัวไกลไม่มา", async () => {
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

test("ฝูงแน่น 6 ตัว ท่าหมู่โดนหลายตัวพร้อมกัน: ตัวช่วยรวมกันไม่เกิน 4 ต่อผู้เล่น", async () => {
  const { room, m } = await packRoom([...PACK, { x: C.x + 200, y: C.y + 100 }, { x: C.x - 200, y: C.y + 60 }]);
  const a = await join(colyseus, room, "pack-cleave", "A");
  put(room, a, { x: C.x, y: C.y - 300 });
  hit(room, a, m[0]!);
  assert.equal(m.filter((b) => b.helpingAgainst(a.sessionId)).length, PACK_DEFAULT.maxHelpers, "ตัวที่ 6 รอ");
  hit(room, a, m[1]!);
  hit(room, a, m[2]!);
  const helpers = m.filter((b) => b.helpingAgainst(a.sessionId)).length;
  assert.equal(helpers, PACK_DEFAULT.maxHelpers);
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

test("เข้าตีก่อนใน 320 px · ไกลกว่านั้นไม่ · มีกำแพงคั่นไม่ · ช่วงกันโดนตอนมาถึงไม่", async () => {
  const wall = compileCollision({ ...MEADOW_01, props: [{ id: "w", x: C.x + 90, y: C.y, flip: false }], defs: { w: { id: "w", label: "w", colliders: [{ shape: "rect", dx: 0, dy: 0, w: 20, h: 600 }], height: 10 } } } as never);
  const { room, m } = await packRoom([C], { collision: wall, arrivalGuardMs: ARRIVAL_GUARD_MS });
  const a = await join(colyseus, room, "pack-first", "A");
  put(room, a, { x: C.x - 120, y: C.y });
  room.advance(2000);
  assert.equal(m[0]!.targetSession, null, "ยังไม่เริ่มเล่น");
  put(room, a, { x: C.x - 330, y: C.y });
  await sendAndWait(room, a, C2S.arrived, {});
  room.advance(5000); // (G1.31) เวลาตั้งตัวหลังจอเปิด
  room.advance(500);
  assert.equal(m[0]!.targetSession, null, "330 px");
  put(room, a, { x: C.x + 150, y: C.y });
  room.advance(500);
  assert.equal(m[0]!.targetSession, null, "หลังกำแพง");
  put(room, a, { x: C.x - 300, y: C.y });
  room.advance(200); // มองหาทุก 200 มิลลิวินาที (PACK_LOOK_EVERY_MS)
  assert.equal(m[0]!.targetSession, a.sessionId);
  room.advance(4000);
  assert.ok(state(room, a).hp < state(room, a).maxHp, "โดนตีทั้งที่ไม่ได้ตีก่อน");
});

/** (G6.100) ทำให้มอนในห้องทดสอบเป็นตัวเดี่ยว (ค่าเดียวกับ looseDef ของแมพจริง) */
const loosen = (b: MonsterBrain) => void ((b as unknown as { def: MonsterBrain["def"] }).def = { ...b.def, loose: true });

test("(G6.102) ตัวเดี่ยวเข้าตีก่อนเหมือนตัวในฝูง (เดิม G6.100 รอให้ถูกตีก่อน)", async () => {
  const { room, m } = await packRoom([C, { x: C.x + 1200, y: C.y }]);
  loosen(m[0]!);
  const a = await join(colyseus, room, "loose-first", "A");
  for (const [i, x] of [[0, C.x - 300], [1, C.x + 900]] as const) {
    put(room, a, { x, y: C.y });
    room.advance(250);
    assert.equal(m[i]!.targetSession, a.sessionId, i ? "ตัวในฝูง" : "ตัวเดี่ยว");
  }
});

test("(G6.162) ตีตัวเดี่ยว เพื่อนข้าง ๆ เข้ามาช่วย · ตีฝูงแล้วตัวเดี่ยวใกล้ ๆ ก็มา", async () => {
  // สองแถวห่างกัน 1500 px: แถวบนตัวแรกเป็นตัวเดี่ยว แถวล่างตัวกลางเป็นตัวเดี่ยว
  const row = (y: number) => [0, 110, 220].map((dx) => ({ x: C.x + dx, y }));
  const { room, m } = await packRoom([...row(C.y), ...row(C.y + 1500)]);
  loosen(m[0]!);
  loosen(m[4]!);
  const a = await join(colyseus, room, "loose-hit", "A");
  put(room, a, { x: C.x - 300, y: C.y });
  hit(room, a, m[0]!);
  assert.deepEqual(m.slice(0, 3).map((b) => b.targetSession !== null), [true, true, true], "ตัวเดี่ยวเรียกเพื่อน");
  const b = await join(colyseus, room, "loose-help", "B");
  put(room, b, { x: C.x - 300, y: C.y + 1500 });
  hit(room, b, m[3]!);
  assert.deepEqual(m.slice(3).map((x) => x.targetSession !== null), [true, true, true], "ตัวเดี่ยวห่าง 110 และตัวในฝูงห่าง 220 มา");
  assert.equal(m[4]!.helpingAgainst(b.sessionId), true);
});

test("(G6.162) บอสไม่ออกมาช่วยมอนตัวเล็ก · ตีบอสแล้วมอนใกล้ ๆ มาช่วยบอส", async () => {
  const { room, m } = await packRoom([C, { x: C.x + 110, y: C.y }]);
  (m[1] as unknown as { def: MonsterBrain["def"] }).def = { ...m[1]!.def, boss: true };
  const a = await join(colyseus, room, "pack-boss", "A");
  put(room, a, { x: C.x - 330, y: C.y });
  hit(room, a, m[0]!);
  assert.deepEqual(m.map((b) => b.targetSession !== null), [true, false], "บอสไม่มา");
  const b = await join(colyseus, room, "pack-boss-2", "B");
  put(room, b, { x: C.x + 500, y: C.y });
  m[0]!.targetSession = null;
  hit(room, b, m[1]!);
  assert.equal(m[1]!.targetSession, b.sessionId);
  assert.equal(m[0]!.helpingAgainst(b.sessionId), true, "มอนใกล้ ๆ มาช่วยบอส");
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
    playersNear: undefined, // (G18.171) ถามจาก targetablePlayers ข้างบน
    resolveMonsterAttack: () => {},
  });
  // (G18.171) ตัวละครนี้ไม่มีที่นั่ง ห้องจึงไม่รู้ว่ามีจอเห็นมอน: บอกแทน
  for (const b of brains) b.watchers = 1;
  const calm: P[] = [HOLLOWWOOD_01.spawn, ...HOLLOWWOOD_01.links!.flatMap((l) => [{ x: l.x, y: l.y }, l.arrive])];
  for (const spot of calm) {
    Object.assign(me, { x: spot.x, y: spot.y });
    room.advance(5000);
    assert.equal(brains.filter((b) => b.targetSession !== null).length, 0, `ถูกเล็งที่ ${spot.x},${spot.y}`);
  }
  const beside = (b: MonsterBrain) => ({ x: b.state.x + 60, y: b.state.y });
  // (G6.100) ตัวเดี่ยวและคู่ (def.loose) ของแมพจริงอยู่ในห้องด้วย · (G6.102) เข้าตีก่อนเหมือนตัวในฝูง
  assert.ok(brains.some((b) => b.def.loose) && brains.some((b) => !b.def.loose));
  const prey = brains.find((b) => b.def.loose && b.pack!.reaches(b.state, beside(b)) && !b.pack!.inHaven(beside(b)))!;
  Object.assign(me, beside(prey));
  room.advance(200);
  assert.ok(brains.some((b) => b.targetSession === "s"));
  t.diagnostic(`เล็ง ${brains.filter((b) => b.targetSession === "s").length} ตัว`);
});
