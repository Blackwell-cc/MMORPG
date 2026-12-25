import { WARRIOR_BASH, warriorSkillDamage } from "@upclass/shared/data/warrior.ts";
// (G6.3 / G7.21 แชมป์ 15 ธ.ค. 2026) มอนทุ่งใบอ่อนในห้องแมพจริง: ท่ารูปพัดกับแนวตรง (ล็อกทิศตอนเริ่มง้าง) · BREAK ระหว่างง้างยกเลิกท่า
// กระต่ายถอยแล้วกลับ · ด้วงพุ่งตรงหยุดที่กำแพง · ของดรอปหลายชิ้นวางไม่ทับกัน · ค่าทั้งหมดเป็นค่าทดลองจาก JSON ของ Codex ยังไม่อนุมัติ
// วางมอนข้างผู้เล่นด้วย youngleafMinDistance: 0 (เกมจริงห่างจุดเกิดอย่างน้อย 402 ตรวจใน youngleaf-services.test.ts)
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, type AreaShape } from "@upclass/shared";
import { FIRST_MAP } from "@upclass/shared";
import { PLAYER } from "@upclass/shared/data/player.ts";
import type { YoungleafSite } from "@upclass/shared/data/youngleaf.ts";
import { isBlocked, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { angleTo, distance, isInArea, normalizeAngle, type Point } from "@upclass/shared/rules/geometry.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { resetFieldRoomConfig, type FieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import type { MonsterBrain, PendingAttack } from "../../src/rooms/monsters.ts";
import { DROP_GAP, DROP_RADIUS } from "../../src/loot/drop-layout.ts";
import { join, joinReady, makeRoom, newRequestId, sendAndWait, until, type TestPlayer } from "../rooms/helpers.ts";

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
const HP0 = 100;

async function room1(typeId: string, dx = 60, extra: Partial<FieldRoomConfig> = {}) {
  const site: YoungleafSite = { typeId, dx, dy: 0 };
  return makeRoom(colyseus, { slimes: [], spawn: SPAWN, youngleafSites: [site], youngleafMinDistance: 0, ...extra });
}

const hpOf = (room: FieldRoom, p: TestPlayer) => room.state.players.get(p.sessionId)!.hp;
function place(room: FieldRoom, p: TestPlayer, at: Point) {
  const s = room.state.players.get(p.sessionId)!;
  s.x = at.x;
  s.y = at.y;
}
/** จุดที่อยู่ห่าง along ตามทิศ angle และ across ตั้งฉาก จากจุด o */
const local = (o: Point, angle: number, along: number, across: number): Point => ({
  x: o.x + Math.cos(angle) * along - Math.sin(angle) * across,
  y: o.y + Math.sin(angle) * along + Math.cos(angle) * across,
});

/** มอนนิ่ง (aggro 0) จนกว่าจะโดนตี: A ตีปกติ 1 ครั้ง แล้วเดินเวลาทีละ 25 จนมอนเริ่มง้าง */
async function provoke(room: FieldRoom, a: TestPlayer, m: MonsterBrain): Promise<PendingAttack> {
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: m.state.x, aimY: m.state.y });
  for (let t = 0; t < 1500 && !m.attack; t += 25) room.advance(25);
  assert.ok(m.attack, `${m.id} โดนตีแล้วเริ่มง้างท่า`);
  return m.attack!;
}
function runTo(room: FieldRoom, at: number) {
  while (room.now < at) room.advance(Math.min(25, at - room.now));
}

test("เห็ดง่วงงุน ท่าพัด: r94 กว้าง 80° ทิศล็อกตอนเริ่มง้าง · คนในพัดโดน 6 คนนอกพัดไม่โดน · เป้าเดินอ้อมไปข้างหลังแล้วไม่โดน", async () => {
  const { room } = await room1("puffcap.sleepy");
  const a = await join(colyseus, room, "yl-cone-a", "A");
  const b = await join(colyseus, room, "yl-cone-b", "B");
  const c = await join(colyseus, room, "yl-cone-c", "C");
  const m = room.monster("puffcap-1")!;
  assert.equal(m.def.typeId, "puffcap.sleepy");
  assert.deepEqual([b, c].map((p) => distance(room.state.players.get(p.sessionId)!, m.state) > 30), [true, true]);
  // B, C ยืนไกลก่อน ไม่ให้ติดพัดตอน A ยั่ว
  place(room, b, { x: 300, y: 300 });
  place(room, c, { x: 300, y: 400 });
  const attack = await provoke(room, a, m);
  const area = attack.area as Extract<AreaShape, { shape: "cone" }>;
  assert.equal(attack.move.moveId, "puffcap.bonk");
  assert.equal(area.shape, "cone");
  assert.equal(area.radius, 22 + 72);
  assert.ok(Math.abs(area.spread - (80 * Math.PI) / 180) < 1e-9);
  assert.ok(Math.abs(normalizeAngle(area.angle - angleTo(m.state, room.state.players.get(a.sessionId)!))) < 1e-6, "พัดหันหาเป้าตอนเริ่ม");
  await until(() => a.actions.some((e) => e.moveId === "puffcap.bonk"), "เห็นท่าเริ่มง้าง");
  const ev = a.actions.find((e) => e.moveId === "puffcap.bonk")!;
  assert.deepEqual(ev.area, area, "ประกาศพื้นที่ให้เครื่องผู้เล่นวาด");
  assert.equal(ev.angle, area.angle);
  assert.equal(ev.resolvesAt - ev.startedAt, 530);

  const o = { x: area.x, y: area.y };
  place(room, a, local(o, area.angle, -70, 0)); // A เดินอ้อมไปหลังมอน
  place(room, b, local(o, area.angle, 0, 70)); // ข้างตัว 90° นอกพัด
  place(room, c, local(o, area.angle, 60, 20)); // ในพัด
  room.advance(100);
  assert.equal(m.attack, attack, "ยังง้างอยู่");
  assert.equal(m.state.facing, area.angle, "ระหว่างง้างไม่หันตามเป้า");
  runTo(room, attack.resolvesAt + 50);
  assert.deepEqual([hpOf(room, a), hpOf(room, b), hpOf(room, c)], [HP0, HP0, HP0 - 6]);
});

test("กระต่ายต้นกล้า ท่าแนวตรง: ยาว 127 กว้าง 48 · ไกลตามแนวโดน ข้างแนวไม่โดน · ระหว่างง้างถอยหลัง 24 แล้วกลับที่เดิมตอนเตะ", async () => {
  const { room } = await room1("bun.sprout");
  const a = await join(colyseus, room, "yl-rect-a", "A");
  const b = await join(colyseus, room, "yl-rect-b", "B");
  const c = await join(colyseus, room, "yl-rect-c", "C");
  const m = room.monster("bun-1")!;
  place(room, b, { x: 300, y: 300 });
  place(room, c, { x: 300, y: 400 });
  const attack = await provoke(room, a, m);
  const area = attack.area as Extract<AreaShape, { shape: "rect" }>;
  assert.equal(attack.move.moveId, "bun.kick");
  assert.deepEqual([area.shape, area.length, area.width], ["rect", 22 + 105, 48]);
  const o = { x: area.x, y: area.y };
  assert.deepEqual(attack.origin, o);
  place(room, b, local(o, area.angle, 125, 0)); // ปลายแนว (ไกลกว่ารัศมีพัดของเห็ด)
  place(room, c, local(o, area.angle, 50, 24 + PLAYER.bodyRadius + 6)); // ข้างแนวเลยขอบ
  assert.ok(isInArea(area, ...xy(room, b), PLAYER.bodyRadius) && !isInArea(area, ...xy(room, c), PLAYER.bodyRadius));

  runTo(room, attack.startedAt + (attack.resolvesAt - attack.startedAt) * 0.55);
  const back = distance(m.state, o);
  assert.ok(back > 22 && back <= 24 + 1e-6, `ครึ่งทางถอยหลัง ~24 (${back.toFixed(1)})`);
  assert.ok(Math.abs(normalizeAngle(angleTo(o, m.state) - (area.angle + Math.PI))) < 0.01, "ถอยทางตรงข้ามกับเป้า");
  runTo(room, attack.resolvesAt + 1);
  assert.ok(distance(m.state, o) < 0.5, "เตะตอนกลับถึงจุดเริ่ม");
  room.advance(50);
  assert.deepEqual([hpOf(room, a), hpOf(room, b), hpOf(room, c)], [HP0 - 7, HP0 - 7, HP0]);
});

function xy(room: FieldRoom, p: TestPlayer): [number, number] {
  const s = room.state.players.get(p.sessionId)!;
  return [s.x, s.y];
}

test("ด้วงลูกโอ๊ก: แนวตรงยาว 157 แล้วพุ่งตรงตามทิศที่ล็อก 96 ใน 160ms · ไม่โดนซ้ำ", async () => {
  const { room } = await room1("beetle.acorn", 80);
  const a = await join(colyseus, room, "yl-charge-a", "A");
  const m = room.monster("beetle-1")!;
  const attack = await provoke(room, a, m);
  const area = attack.area as Extract<AreaShape, { shape: "rect" }>;
  assert.deepEqual([attack.move.moveId, area.shape, area.length], ["beetle.charge", "rect", 22 + 135]);
  const o = { x: m.state.x, y: m.state.y };
  runTo(room, attack.resolvesAt + 1);
  assert.equal(hpOf(room, a), HP0 - 10);
  runTo(room, attack.resolvesAt + 250);
  const moved = distance(o, m.state);
  assert.ok(Math.abs(moved - 96) < 1, `พุ่งครบ 96 (${moved.toFixed(1)})`);
  assert.ok(Math.abs(normalizeAngle(angleTo(o, m.state) - area.angle)) < 0.01, "พุ่งตรงตามทิศที่ล็อก");
  assert.equal(hpOf(room, a), HP0 - 10, "พุ่งผ่านแล้วไม่โดนซ้ำ");
});

test("ด้วงพุ่งชนกำแพง: หยุดที่ขอบ ไม่ทะลุ ไม่จม", async () => {
  // กำแพงแนวตั้งด้านซ้ายของ A · ด้วงอยู่ขวา พุ่งไปทางซ้าย 96 จะเลยขอบกำแพง
  const wall: CollisionWorld = { width: FIRST_MAP.width, height: FIRST_MAP.height, circles: [], rects: [{ x0: 900, y0: 600, x1: 970, y1: 1000 }] };
  const spawn = { x: 1010, y: 800 };
  const { room } = await makeRoom(colyseus, {
    slimes: [],
    spawn,
    collision: wall,
    youngleafSites: [{ typeId: "beetle.acorn", dx: 70, dy: 0 }],
    youngleafMinDistance: 0,
  });
  const a = await join(colyseus, room, "yl-wall-a", "A");
  const m = room.monster("beetle-1")!;
  const attack = await provoke(room, a, m);
  runTo(room, attack.resolvesAt + 400);
  assert.ok(!isBlocked(wall, m.state.x, m.state.y, m.def.bodyRadius), "ไม่จมในกำแพง");
  assert.ok(m.state.x >= 970 + m.def.bodyRadius - 0.5, `หยุดที่ขอบกำแพง (x ${m.state.x.toFixed(1)})`);
  assert.ok(m.state.x < 1010, "พุ่งไปทางเป้าแล้ว");
});

// (G5.14 × G6.3 แชมป์ 16 ธ.ค. หัวหน้าขอ) กระแทกโล่ลงระหว่างด้วงพุ่ง: เลิกพุ่ง กระเด็นออกจากผู้ตี ไม่พุ่งต่อหลังสตันหมด
test("กระแทกโล่ใส่ด้วงที่กำลังพุ่ง: เลิกพุ่งทันที กระเด็นออกจากผู้ตีตามระยะสกิล ไม่พุ่งต่อ", async () => {
  const { room } = await room1("beetle.acorn", 80);
  const a = await joinReady(colyseus, room, "yl-bash-charge-a", "A");
  const m = room.monster("beetle-1")!;
  const charging = () => (m as unknown as { charge: { left: number } | null }).charge;
  const attack = await provoke(room, a, m);
  const area = attack.area as Extract<AreaShape, { shape: "rect" }>;
  // ทิศพุ่งล็อกแล้ว: A ก้าวออกข้างทาง ด้วงพุ่งเต็ม 96 ไม่ชนตัว A (ไม่โดนด้วย) แต่ยังอยู่ในระยะกระแทกโล่
  const o = { x: m.state.x, y: m.state.y };
  const side = local(o, area.angle, 48, 100);
  place(room, a, side);
  // จังหวะโดนของกระแทกโล่ (302 ms หลังเริ่ม) ตกกลางช่วงพุ่ง 160 ms
  runTo(room, attack.resolvesAt + 80 - 302);
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "skill", skillId: "warrior.bash", aimX: m.state.x, aimY: m.state.y });
  await until(() => a.actions.some((e) => e.moveId === "warrior.bash"), "ประกาศกระแทกโล่");
  const hitAt = a.actions.find((e) => e.moveId === "warrior.bash")!.startedAt + 302;
  const hp = m.state.hp;
  let seen = false;
  while (m.state.hp === hp && room.now < hitAt + 100) {
    if (charging()) seen = true;
    room.advance(10);
  }
  assert.ok(seen, "ด้วงพุ่งอยู่ก่อนโดนกระแทก");
  assert.equal(m.state.hp, hp - warriorSkillDamage("warrior.bash", 1), "กระแทกโล่โดนหนึ่งครั้งเต็ม");
  assert.equal(charging(), null, "เลิกพุ่งทันที");
  const travelled = distance(o, m.state);
  assert.ok(travelled > 5 && travelled < 96 - 5, `โดนกลางทางพุ่ง (พุ่งไปแล้ว ${travelled.toFixed(1)} จาก 96)`);
  await until(() => a.hits.some((h) => h.targetId === m.id && h.knockback), "ผลโดนมีการกระเด็น");
  const hit = a.hits.find((h) => h.targetId === m.id && h.knockback)!;
  const knockTo = { x: hit.knockback!.toX, y: hit.knockback!.toY };
  assert.ok(Math.abs(distance(knockTo, { x: m.state.x, y: m.state.y }) - WARRIOR_BASH.beats[0]!.knockback!.distance) < 1, "กระเด็นตามระยะสกิลจากจุดที่โดน");
  runTo(room, hit.knockback!.endsAt + 25);
  assert.ok(distance(m.state, knockTo) < 1, `ถึงจุดกระเด็น (${m.state.x.toFixed(1)}, ${m.state.y.toFixed(1)})`);
  assert.ok(distance(side, m.state) > distance(side, o), "กระเด็นออกจากผู้ตี");
  const end = { x: m.state.x, y: m.state.y };
  runTo(room, hit.stunUntil! + 60);
  // ด้วงพุ่ง 600 px/วินาที = 30 px ต่อรอบ 50 ms · เดินไล่ 92 px/วินาที = 4.6 px ต่อรอบ (ไม่เกิน 2 รอบในช่วงนี้)
  const moved = distance(end, m.state);
  assert.equal(charging(), null, "ไม่กลับมาพุ่ง");
  assert.ok(moved <= m.def.chaseSpeed * 0.1 + 0.5, `หลังสตันขยับแค่ก้าวเดินไล่ ไม่พุ่งต่อ (${moved.toFixed(1)} px)`);
  assert.ok(distance(m.state, side) <= distance(end, side), "หลังสตันเดินเข้าหา A");
  assert.equal(hpOf(room, a), HP0, "ด้วงไม่โดน A (ก้าวออกข้างทางแล้ว)");
});

test("กระเด็นอย่างเดียว (ไม่สตัน) ก็หยุดด้วงพุ่ง: knockBack ล้างการพุ่ง ไม่พุ่งต่อระหว่างกระเด็น", async () => {
  // กระแทกโล่สตันด้วย และ stun() ล้างการพุ่งอยู่แล้ว · ข้อนี้ตรวจ knockBack() เองเผื่อมีของกระเด็นที่ไม่สตันในอนาคต
  const { room } = await room1("beetle.acorn", 80);
  const a = await join(colyseus, room, "yl-knock-charge-a", "A");
  const m = room.monster("beetle-1")!;
  const charging = () => (m as unknown as { charge: { left: number } | null }).charge;
  const attack = await provoke(room, a, m);
  const area = attack.area as Extract<AreaShape, { shape: "rect" }>;
  const o = { x: m.state.x, y: m.state.y };
  const side = local(o, area.angle, 48, 100);
  place(room, a, side);
  while (!charging() && room.now < attack.resolvesAt + 200) room.advance(10);
  assert.ok(charging(), "ด้วงเริ่มพุ่ง");
  const to = m.knockBack((room as unknown as { cfg: FieldRoomConfig }).cfg.collision, side, 165, 282, room.now);
  assert.equal(charging(), null, "knockBack ล้างการพุ่ง");
  assert.equal(m.state.stunUntil, 0, "ไม่ได้สตัน");
  // ช่วงกระเด็น 282 ms: ไปถึงจุดกระเด็น ไม่กลับมาพุ่ง (หลังฟื้นจากท่าแล้วเดินไล่ตามปกติ)
  let closest = Infinity;
  for (const end = room.now + 282 + 50; room.now < end; ) {
    room.advance(10);
    closest = Math.min(closest, distance(m.state, to));
    assert.equal(charging(), null, "ไม่กลับมาพุ่ง");
  }
  assert.ok(closest < 1, `ถึงจุดกระเด็น (ใกล้สุด ${closest.toFixed(2)} px)`);
});

test("โล่แตกระหว่างปูหินง้างท่าหนีบ: ยกเลิกท่า ไม่มีใครโดน (สวิตช์ monsterBreak เปิด)", async () => {
  // (G3.10) ตัวเลขแบบหักโล่ก่อนทั้งฮิต · ค่าเริ่ม 65/35 ตรวจใน rooms/group-hits.test.ts
  const { room } = await room1("crab.pebble", 60, { monsterBreak: true, shieldSplitPct: 100 });
  const a = await join(colyseus, room, "yl-break-a", "A");
  const m = room.monster("crab-1")!;
  assert.deepEqual([m.state.shield, m.state.shieldMax], [96, 96], "โล่ปูหิน 96 ตาม level4 profile ที่ปรับแล้ว");
  m.state.shield = 30; // ให้ตี 2 ครั้งแตก (18 + 24) ระหว่างง้าง 620
  const t0 = room.now;
  const attack = await provoke(room, a, m);
  assert.equal(attack.move.moveId, "crab.pinch");
  assert.equal(m.state.shield, 12);
  runTo(room, t0 + 450);
  assert.equal(m.attack, attack, "ยังง้างอยู่");
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: m.state.x, aimY: m.state.y });
  while (m.state.shield > 0 && room.now < attack.resolvesAt) room.advance(25);
  assert.ok(room.now < attack.resolvesAt, "โล่แตกก่อนท่าลง");
  assert.deepEqual([m.state.shield, m.state.mode, m.attack], [0, "stunned", null]);
  runTo(room, attack.resolvesAt + 200);
  assert.equal(hpOf(room, a), HP0, "ท่าหนีบถูกยกเลิก");
  await until(() => a.hits.some((h) => h.broke === true), "เห็นโล่แตก");
  assert.ok(!a.hits.some((h) => h.targetKind === "player"), "ไม่มีผลโดนผู้เล่น");
});

test("มอนตายดรอป 1 ชิ้น (G6.46): วางไม่ทับของกีดขวาง", async () => {
  // สไลม์ (ตาราง 7 แถว ตัวสุ่ม 0.1 ได้ 3 ชิ้น) ตายข้างต้นไม้: ช่องที่ทับต้นไม้ย้ายไปที่ว่าง
  const tree: CollisionWorld = { width: FIRST_MAP.width, height: FIRST_MAP.height, circles: [{ x: 1160, y: 820, r: 30 }], rects: [] };
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1040, y: 800 }, collision: tree });
  const a = await join(colyseus, room, "yl-drops-a", "A");
  const slime = room.monster("slime-1")!;
  for (let i = 0; i < 6 && slime.state.mode !== "dead"; i++) {
    await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: slime.state.x, aimY: slime.state.y });
    room.advance(450);
  }
  // (G6.46 แชมป์ 19 ธ.ค. แก้ตั้งใจ) มอน 1 ตัวดรอป 1 ชิ้น · การวางหลายชิ้นเป็นตาราง (ปาร์ตี้ของใครของมัน) ตรวจที่ layoutDrops ใน youngleaf-services.test.ts
  await until(() => room.state.drops.size === 1, "ดรอป 1 ชิ้น");
  const drops = [...room.state.drops.values()].map((d) => ({ x: d.x, y: d.y }));
  for (const [i, p] of drops.entries()) {
    assert.ok(!isBlocked(tree, p.x, p.y, DROP_RADIUS), `ชิ้นที่ ${i} ไม่ทับต้นไม้`);
    for (const q of drops.slice(i + 1)) assert.ok(distance(p, q) >= DROP_GAP - 1e-6, "ไม่ทับกัน");
  }
});
