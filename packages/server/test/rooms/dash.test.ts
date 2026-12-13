// Dash (Shift) ฝั่งเซิร์ฟเวอร์: ระยะ ชนของ คูลดาวน์ กดรัว ช่วงหลบ ตอนย้ายแมพ ทุ่งและเมือง · เจ้าของไฟล์: ลูกทีม ก (13 ธ.ค. 2026)
// ค่าที่ใช้ตรวจมาจาก DASH ใน shared data/dash.ts (ข้อเสนอ รอเจ้าของอนุมัติ) เปลี่ยนค่าแล้วเทสต์ยังตรวจตามค่าใหม่
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type TransferEvent } from "@upclass/shared";
import { DASH } from "@upclass/shared/data/dash.ts";
import { MEADOW_01, TOWN_01, propDefsOf } from "@upclass/shared/data/maps.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { compileCollision, isBlocked, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { MEADOW_WATER } from "../../src/rooms/monsters.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { configureEntry, resetEntry } from "../../src/world/entry.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait, until, type TestPlayer } from "./helpers.ts";

let colyseus: ColyseusTestServer;
before(async () => {
  colyseus = await bootFreePort(createServer(createMemoryServices()));
});
after(async () => {
  await colyseus.shutdown();
});
afterEach(async () => {
  resetFieldRoomConfig();
  resetTownRoomConfig();
  resetEntry();
  resetTransferDesk();
  resetPresence();
  await colyseus.cleanup();
});

const R = PLAYER.bodyRadius;
const EPS = 0.01;
const overlaps = (w: CollisionWorld, x: number, y: number) => isBlocked(w, x, y, R - EPS);
/** ห้องทุ่งและห้องเมืองใช้ตัวช่วยเดียวกัน (sendAndWait ต้องการแค่ waitForMessage) */
type AnyRoom = FieldRoom | TownRoom;

let seq = 0;
async function dash(room: AnyRoom, p: TestPlayer, dirX: number, dirY: number, s = ++seq) {
  await sendAndWait(room as FieldRoom, p, C2S.dash, { seq: s, dirX, dirY });
  return s;
}
const me = (room: AnyRoom, p: TestPlayer) => room.state.players.get(p.sessionId)!;
const clockOf = (room: AnyRoom) => room.state.serverTime;
/** ข้อความปฏิเสธ Dash ล่าสุดที่ห้องส่งมา (รอให้มาถึงเครื่องผู้เล่นก่อน) */
async function lastRejection(p: TestPlayer, count: number) {
  await until(() => p.rejected.length >= count, `ได้ข้อความปฏิเสธครบ ${count}`);
  return p.rejected.at(-1)!;
}
/** เดินเวลาทีละรอบจนเงื่อนไขเป็นจริง */
function advanceUntil(room: AnyRoom, check: () => boolean, label: string, maxMs = 15_000) {
  for (let t = 0; t <= maxMs; t += 50) {
    if (check()) return;
    room.advance(50);
  }
  assert.fail(`ไม่ถึงเงื่อนไขใน ${maxMs} ms: ${label}`);
}
/** ฟังตั๋วย้ายแมพ (ตัวช่วยเดิมไม่ได้เก็บ) */
function transfersOf(p: TestPlayer) {
  const list: TransferEvent[] = [];
  p.sdk.onMessage(S2C.transfer, (m: TransferEvent) => list.push(m));
  return list;
}

// ------------------------------------------------------------------ ทุ่ง: ระยะและเวลา

test("Dash ที่โล่ง: พุ่ง DASH.distance ตามทิศ (ทำให้ยาว 1 เอง) ภายใน DASH.durationMs · ระหว่างพุ่งไม่รับทิศเดิน · จบแล้วเดินต่อ · คนอื่นเห็นตำแหน่งใหม่", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, "key-dash-open-a", "A");
  const b = await join(colyseus, room, "key-dash-open-b", "B");
  const pa = me(room, a);
  // กดเดินลงค้างไว้ก่อน แล้ว Dash ไปทางขวา (ทิศ 5,0 ไม่ยาว 1)
  await sendAndWait(room, a, C2S.input, { seq: 1, moveX: 0, moveY: 1 });
  room.advance(50);
  const start = { x: pa.x, y: pa.y };
  const t0 = clockOf(room);
  await dash(room, a, 5, 0);
  assert.equal(pa.dashUntil, t0 + DASH.durationMs, "dashUntil = เริ่ม + durationMs");
  assert.equal(pa.dashReadyAt, t0 + DASH.cooldownMs, "dashReadyAt = เริ่ม + cooldownMs");
  assert.equal(pa.facing, 0, "หันไปทางที่พุ่ง");

  // ความเร็วคงที่: ทุกรอบ 50 ms ได้ 50/180 ของระยะ จนครบ ไม่ขยับแกน y (ทิศเดินถูกพัก)
  const seen: number[] = [];
  for (let t = 50; t <= DASH.durationMs + 50; t += 50) {
    room.advance(50);
    const want = DASH.distance * Math.min(1, t / DASH.durationMs);
    assert.ok(Math.abs(pa.x - (start.x + want)) < 1e-6, `${t} ms: x ${pa.x} ควรเป็น ${start.x + want}`);
    assert.equal(pa.y, start.y, `${t} ms: ไม่เดินลงระหว่างพุ่ง`);
    seen.push(pa.x - start.x);
  }
  assert.deepEqual(seen.map((d) => Math.round(d)), [50, 100, 150, 180]);
  // พุ่งจบแล้ว ทิศเดินที่กดค้างไว้ทำงานต่อทันที
  room.advance(50);
  assert.ok(Math.abs(pa.x - (start.x + DASH.distance)) < 1e-6, "พุ่งจบแล้ว x คงที่");
  assert.ok(Math.abs(pa.y - (start.y + (PLAYER.walkSpeed * 50) / 1000)) < 1e-6, "เดินลงต่อ 11 พิกเซลต่อรอบ");

  // คนอื่นเห็นตำแหน่งใหม่และเวลาพุ่งเดียวกัน
  (room as any).broadcastPatch();
  // สถานะส่งเลขทศนิยมแบบ float32 เมื่อคลาดไม่เกิน 1e-4 (colyseus/schema) เครื่องอื่นจึงเห็นต่างจากเซิร์ฟเวอร์ไม่เกินนั้น
  const near = (v: number | undefined, w: number) => v !== undefined && Math.abs(v - w) < 1e-3;
  await until(() => near(b.state.players.get(a.sessionId)?.x, pa.x) && near(b.state.players.get(a.sessionId)?.y, pa.y), "B เห็นตำแหน่งใหม่ของ A");
  const asSeenByB = b.state.players.get(a.sessionId);
  assert.deepEqual([asSeenByB.dashUntil, asSeenByB.dashReadyAt], [pa.dashUntil, pa.dashReadyAt], "B เห็น dashUntil/dashReadyAt ของ A");
  assert.equal(a.rejected.length, 0);
});

// ------------------------------------------------------------------ ทุ่ง: ชนของ

test("Dash ชนกำแพงบาง (20 px) แล้วหยุดชิดขอบทุกระยะเริ่ม ไม่ทะลุ ไม่จม · พุ่งเฉียงไถลตามกำแพง", async () => {
  const WALL: CollisionWorld = { width: 2400, height: 1600, circles: [], rects: [{ x0: 1300, y0: 600, x1: 1320, y1: 1000 }] };
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1200, y: 800 }, collision: WALL });
  const a = await join(colyseus, room, "key-dash-wall", "A");
  const pa = me(room, a);
  for (const startX of [1120, 1150, 1190, 1230, 1270, 1283]) {
    pa.x = startX;
    pa.y = 800;
    await dash(room, a, 1, 0);
    for (let i = 0; i < 5; i++) {
      room.advance(50);
      assert.ok(!overlaps(WALL, pa.x, pa.y), `เริ่ม ${startX}: จมในกำแพงที่ ${pa.x}`);
      assert.ok(pa.x < 1300, `เริ่ม ${startX}: ทะลุกำแพงไปที่ ${pa.x}`);
    }
    const want = Math.min(startX + DASH.distance, 1300 - R);
    assert.ok(Math.abs(pa.x - want) < 0.5, `เริ่ม ${startX}: หยุดที่ ${pa.x.toFixed(2)} ควรเป็น ${want}`);
    room.advance(DASH.cooldownMs);
  }
  // พุ่งเฉียงขึ้นขวา 45 องศาเข้ากำแพง: ชนแล้วไถลขึ้นตามกำแพง ไม่ทะลุ
  pa.x = 1250;
  pa.y = 800;
  await dash(room, a, 1, -1);
  room.advance(DASH.durationMs + 50);
  assert.ok(Math.abs(pa.x - (1300 - R)) < 0.5, `ชิดกำแพง x ${pa.x.toFixed(2)}`);
  assert.ok(pa.y < 800 - 100, `ไถลขึ้นตามกำแพง y ${pa.y.toFixed(1)}`);
  assert.equal(a.rejected.length, 0);
});

test("Dash ชนลำธารในทุ่งจริงแล้วหยุดฝั่งเดิม ไม่ข้ามน้ำ (ถ้าไม่มีขอบชน พุ่งระยะนี้ข้ามลำธารพ้นไปได้)", async () => {
  const meadow = compileCollision(MEADOW_01);
  // ลำธารเป็นแถบสูง 16 พิกเซลซ้อนกัน · หาแถบที่ยืนชิดฝั่งตะวันตกได้ และถ้าไม่มีขอบชน Dash จะพาตัวพ้นฝั่งตะวันออก
  const candidates = MEADOW_WATER.rects.map((w) => {
    const y = (w.y0 + w.y1) / 2;
    let x = w.x0 - R - 1;
    while (x > w.x0 - R - 60 && isBlocked(meadow, x, y, R + 0.5)) x -= 1;
    return { w, at: { x, y } };
  });
  const pick = candidates.find(({ w, at }) => !isBlocked(meadow, at.x, at.y, R + 0.5) && at.x + DASH.distance > w.x1 + R + 4 && at.y > 300);
  assert.ok(pick, "มีแถบลำธารที่ Dash ข้ามพ้นได้ถ้าไม่มีขอบชน");
  const { w, at } = pick;
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: at, collision: meadow });
  const a = await join(colyseus, room, "key-dash-water", "A");
  const pa = me(room, a);
  assert.deepEqual([pa.x, pa.y], [at.x, at.y]);
  await dash(room, a, 1, 0);
  for (let i = 0; i < 5; i++) {
    room.advance(50);
    assert.ok(!overlaps(meadow, pa.x, pa.y), `จมในน้ำ/ของที่ (${pa.x.toFixed(1)}, ${pa.y.toFixed(1)})`);
  }
  assert.ok(pa.x <= w.x0 - R + EPS, `หยุดฝั่งตะวันตกของน้ำ x ${pa.x.toFixed(2)} (น้ำเริ่ม ${w.x0})`);
  assert.ok(pa.x > at.x, "ขยับเข้าหาน้ำได้ก่อนชน");
});

// ------------------------------------------------------------------ คูลดาวน์และกดรัว

test("Dash คูลดาวน์: กดซ้ำระหว่างพุ่ง = dash-busy · หลังพุ่งจบก่อนครบ = dash-cooldown · ครบแล้วพุ่งได้ · ทิศ 0/NaN = dash-bad-direction", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, "key-dash-cd", "A");
  const pa = me(room, a);
  const t0 = clockOf(room);
  await dash(room, a, 0, 1);
  const s2 = await dash(room, a, 1, 0);
  assert.deepEqual(await lastRejection(a, 1), { requestId: String(s2), reason: "dash-busy" });
  room.advance(DASH.durationMs + 20);
  const y1 = pa.y;
  const x1 = pa.x;
  const s3 = await dash(room, a, 1, 0);
  assert.deepEqual(await lastRejection(a, 2), { requestId: String(s3), reason: "dash-cooldown" });
  // ก่อนครบคูลดาวน์ 50 ms ยังไม่ได้
  room.advance(t0 + DASH.cooldownMs - 50 - clockOf(room));
  const s4 = await dash(room, a, 1, 0);
  assert.deepEqual(await lastRejection(a, 3), { requestId: String(s4), reason: "dash-cooldown" });
  assert.deepEqual([pa.x, pa.y], [x1, y1], "ถูกปฏิเสธแล้วไม่ขยับ");
  // ครบพอดีแล้วพุ่งได้
  room.advance(50);
  assert.equal(clockOf(room), t0 + DASH.cooldownMs);
  await dash(room, a, 1, 0);
  assert.equal(pa.dashReadyAt, t0 + 2 * DASH.cooldownMs);
  room.advance(DASH.durationMs + 20);
  assert.ok(Math.abs(pa.x - (x1 + DASH.distance)) < 1e-6, "พุ่งครั้งที่ 2 ได้เต็มระยะ");
  // ทิศผิด: ตอบปฏิเสธ ไม่กินคูลดาวน์
  const before = a.rejected.length;
  for (const bad of [{ seq: 90, dirX: 0, dirY: 0 }, { seq: 91, dirX: Number.NaN, dirY: 1 }, { seq: 92, dirX: "1", dirY: 0 }, { seq: 93 }]) {
    await sendAndWait(room, a, C2S.dash, bad);
  }
  await until(() => a.rejected.length === before + 4, "ปฏิเสธทิศผิดครบ 4");
  assert.deepEqual(a.rejected.slice(before).map((r) => [r.requestId, r.reason]), [
    ["90", "dash-bad-direction"],
    ["91", "dash-bad-direction"],
    ["92", "dash-bad-direction"],
    ["93", "dash-bad-direction"],
  ]);
  assert.equal(pa.dashReadyAt, t0 + 2 * DASH.cooldownMs, "ทิศผิดไม่เปลี่ยนคูลดาวน์");
});

test("Dash กดรัว: ส่ง 200 ข้อความ (seq ใหม่และส่งซ้ำ seq เดิม) ใน 3 วินาที พุ่งได้ครั้งเดียว ระยะเท่าเดิม คูลดาวน์ไม่สั้นลง ส่งซ้ำไม่ได้คำตอบ", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, "key-dash-spam", "A");
  const pa = me(room, a);
  const t0 = clockOf(room);
  const first = await dash(room, a, 1, 0);
  let fresh = 0;
  let sent = 0;
  // ทุกรอบ 50 ms: ยิงรวดเดียว 3 ข้อความ (ส่งซ้ำ seq แรก 1 + seq ใหม่ 2) ไม่รอคำตอบ
  for (let t = 0; t < DASH.cooldownMs - 50; t += 50) {
    a.sdk.send(C2S.dash, { seq: first, dirX: 1, dirY: 0 });
    a.sdk.send(C2S.dash, { seq: ++seq, dirX: 0, dirY: 1 });
    a.sdk.send(C2S.dash, { seq: ++seq, dirX: -1, dirY: 0 });
    sent += 3;
    fresh += 2;
    await until(() => a.rejected.length === fresh, `ห้องตอบครบที่ ${t} ms`);
    room.advance(50);
    if (sent >= 200) break;
  }
  assert.ok(sent >= 170, `ส่งไป ${sent}`);
  room.advance(DASH.durationMs);
  assert.ok(Math.abs(pa.x - (1000 + DASH.distance)) < 1e-6, `ระยะรวม ${pa.x - 1000} = ครั้งเดียว`);
  assert.equal(pa.y, 800, "ไม่มีครั้งที่สองไปทางอื่น");
  assert.equal(pa.dashReadyAt, t0 + DASH.cooldownMs, "คูลดาวน์ไม่ถูกเลื่อนหรือย่อ");
  assert.equal(a.rejected.length, fresh, "ตอบปฏิเสธเฉพาะ seq ใหม่ ส่งซ้ำ seq ที่รับแล้วไม่ตอบ");
  assert.ok(a.rejected.every((r) => r.reason === "dash-busy" || r.reason === "dash-cooldown"));
  // ครบคูลดาวน์แล้ว seq เดิมของ Dash แรกเป็นคำขอใหม่ได้ (เปิดหน้าใหม่อาจนับ seq ใหม่)
  room.advance(t0 + DASH.cooldownMs - clockOf(room));
  await dash(room, a, 0, -1, first);
  room.advance(DASH.durationMs + 20);
  assert.ok(Math.abs(pa.y - (800 - DASH.distance)) < 1e-6, "ครบคูลดาวน์แล้วพุ่งได้อีกครั้งเดียว");
});

// ------------------------------------------------------------------ ช่วงหลบ

/** ผู้เล่นยืนชิดกำแพงด้านซ้าย สไลม์อยู่ทางขวา · Dash เข้ากำแพง = ตัวไม่ขยับ ยังอยู่ในระยะท่ามอน ทดสอบช่วงหลบล้วน ๆ */
async function dodgeScene(key: string) {
  const WALL_LEFT: CollisionWorld = { width: 2400, height: 1600, circles: [], rects: [{ x0: 900, y0: 600, x1: 1050 - R, y1: 1000 }] };
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1050, y: 800 }, collision: WALL_LEFT });
  const a = await join(colyseus, room, `${key}-a`, "A");
  const b = await join(colyseus, room, `${key}-b`, "B");
  me(room, b).x = 1600; // ผู้ชมอยู่นอกวงทุบ
  const slime = room.monster("slime-1")!;
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId("dodge"), kind: "basic", aimX: 1100, aimY: 800 });
  /** รอท่าถัดไปของสไลม์ แล้ว Dash เข้ากำแพงตอน (เวลาโดน - lead) · คืนผลที่ A ได้รับ */
  const nextAttack = async (moveId: string, leadMs: number | null) => {
    advanceUntil(room, () => slime.attack !== null, `สไลม์เริ่ม ${moveId}`);
    const atk = slime.attack!;
    assert.equal(atk.move.moveId, moveId);
    // ห้องตัดสินที่รอบแรกที่ถึง resolvesAt (รอบละ 50)
    const lands = Math.ceil((atk.resolvesAt - clockOf(room)) / 50) * 50 + clockOf(room);
    if (leadMs !== null) {
      room.advance(lands - leadMs - clockOf(room));
      await dash(room, a, -1, 0);
      assert.equal(me(room, a).x, 1050, "Dash เข้ากำแพง ตัวไม่ขยับ");
    }
    room.advance(lands - clockOf(room));
    assert.equal(slime.attack?.actionId === atk.actionId, false, "ท่าตัดสินแล้ว");
    await until(() => a.hits.some((h) => h.actionId === atk.actionId) && b.hits.some((h) => h.actionId === atk.actionId), `ทุกคนได้ผลของ ${moveId}`);
    const hit = a.hits.find((h) => h.actionId === atk.actionId)!;
    assert.deepEqual(b.hits.find((h) => h.actionId === atk.actionId), hit, "คนอื่นเห็นผลเดียวกัน");
    return hit;
  };
  return { room, a, nextAttack };
}

test("ช่วงหลบ: ท่าชนและท่าทุบที่โดนภายใน DASH.invulnerableMs หลังเริ่มพุ่ง พลาด ดาเมจ 0 มีผล dodged ให้ทุกคนเห็น · ท่าที่ไม่ได้พุ่งโดนปกติ", async () => {
  const { room, a, nextAttack } = await dodgeScene("key-dodge-in");
  const lead = Math.min(100, DASH.invulnerableMs - 30); // Dash ก่อนโดน 100 ms อยู่ในช่วงหลบ
  const bump1 = await nextAttack("slime.bump", lead);
  assert.deepEqual([bump1.damage, bump1.dodged, bump1.hpAfter, bump1.killed], [0, true, 100, false], "ชนครั้งแรกพลาด");
  const bump2 = await nextAttack("slime.bump", null); // ยังติดคูลดาวน์ ไม่พุ่ง
  assert.deepEqual([bump2.damage, bump2.dodged, bump2.hpAfter], [6, undefined, 94], "ชนครั้งที่สองโดนปกติ");
  const slam = await nextAttack("slime.slam", lead);
  assert.deepEqual([slam.damage, slam.dodged, slam.hpAfter], [0, true, 94], "ทุบพลาด");
  assert.equal(me(room, a).hp, 94);
});

test("ช่วงหลบ: Dash เร็วเกินจนช่วงหลบหมดก่อนท่าโดน = โดนเต็ม (ชน 6 ทุบ 14)", async () => {
  const { room, a, nextAttack } = await dodgeScene("key-dodge-out");
  // ช่วงหลบจบก่อนรอบที่ท่าโดน 20 ms
  const lead = DASH.invulnerableMs + 20;
  const bump1 = await nextAttack("slime.bump", lead);
  assert.deepEqual([bump1.damage, bump1.dodged, bump1.hpAfter], [6, undefined, 94]);
  const bump2 = await nextAttack("slime.bump", null);
  assert.deepEqual([bump2.damage, bump2.hpAfter], [6, 88]);
  const slam = await nextAttack("slime.slam", lead);
  assert.deepEqual([slam.damage, slam.dodged, slam.hpAfter], [14, undefined, 74]);
  assert.equal(me(room, a).hp, 74);
});

// ------------------------------------------------------------------ ย้ายแมพและล้ม

test("ทุ่งจริง: Dash เข้าวงประตูเมือง ได้ตั๋วแล้วหยุดพุ่งในวง · ถือตั๋วอยู่ Dash = dash-busy ไม่ขยับ", async () => {
  const gate = MEADOW_01.links!.find((l) => l.id === "town-gate")!;
  const meadow = compileCollision(MEADOW_01);
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: gate.arrive!, collision: meadow });
  const a = await join(colyseus, room, "key-dash-gate", "A");
  const tickets = transfersOf(a);
  const pa = me(room, a);
  await dash(room, a, 0, -1);
  for (let i = 0; i < 5; i++) {
    room.advance(50);
    await new Promise((r) => setImmediate(r));
  }
  await until(() => tickets.length === 1, "ได้ตั๋วไปเมือง");
  assert.equal(tickets[0]!.linkId, "town-gate");
  assert.ok(Math.hypot(pa.x - gate.x, pa.y - gate.y) <= gate.radius, `หยุดในวงประตู (${pa.x}, ${pa.y.toFixed(1)})`);
  assert.ok(pa.y > gate.arrive!.y - DASH.distance, "ไม่พุ่งต่อจนสุดระยะหลังได้ตั๋ว");
  assert.ok(pa.dashUntil <= clockOf(room), "dashUntil ถูกตัดเหลือเวลาที่หยุด");
  // ถือตั๋วอยู่: พุ่งไม่ได้ (รอคูลดาวน์ครบก่อน จะได้เห็นว่าเหตุผลคือ busy ไม่ใช่ cooldown · ต้องยังไม่หมดอายุตั๋ว)
  const frozenAt = { x: pa.x, y: pa.y };
  room.advance(Math.max(0, pa.dashReadyAt - clockOf(room)));
  assert.ok(clockOf(room) < tickets[0]!.expiresAt, "ยังถือตั๋วอยู่ตอนครบคูลดาวน์");
  const s = await dash(room, a, 1, 0);
  assert.deepEqual(await lastRejection(a, 1), { requestId: String(s), reason: "dash-busy" });
  room.advance(100);
  assert.deepEqual({ x: pa.x, y: pa.y }, frozenAt, "ถือตั๋วแล้วไม่ขยับ");
});

test("ทุ่ง: ล้มอยู่ Dash = dash-busy · ฟื้นแล้วกำลังลุก Dash = dash-busy", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, "key-dash-down", "A");
  const pa = me(room, a);
  pa.hp = 0;
  const s1 = await dash(room, a, 1, 0);
  assert.deepEqual(await lastRejection(a, 1), { requestId: String(s1), reason: "dash-busy" });
  pa.hp = pa.maxHp;
  pa.upAt = clockOf(room); // เพิ่งลุก
  const s2 = await dash(room, a, 1, 0);
  assert.deepEqual(await lastRejection(a, 2), { requestId: String(s2), reason: "dash-busy" });
  room.advance(PLAYER.getUpMs);
  await dash(room, a, 1, 0);
  room.advance(DASH.durationMs + 20);
  assert.ok(Math.abs(pa.x - (1000 + DASH.distance)) < 1e-6, "ลุกเสร็จแล้วพุ่งได้");
  assert.equal(a.rejected.length, 2);
});

// ------------------------------------------------------------------ เมือง

async function openTown(key: string) {
  configureEntry({ newCharacterMap: TOWN_MAP_ID });
  configureTownRoom({ manualClock: { t: 1_000_000 }, random: () => 0.5, playerSpawnJitter: 0 });
  const room = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  const a = await join(colyseus, room as unknown as FieldRoom, key, "Walker");
  return { room, a, tickets: transfersOf(a) };
}

test("เมือง v69: Dash ที่โล่งได้เต็มระยะ · Dash ชนผนังหน้ากิลด์หยุดชิดผนัง ไม่จม · คูลดาวน์เดียวกัน · Dash เข้าประตูไปทุ่งได้ตั๋ว ถือตั๋วแล้ว dash-busy", async () => {
  const town = compileCollision(TOWN_01);
  const { room, a, tickets } = await openTown("key-dash-town");
  const pa = me(room, a);
  // ที่โล่งใต้จุดเกิด (ตรวจก่อนว่าทางตรงว่างจริง)
  const start: Point = { x: pa.x, y: pa.y };
  for (let d = 0; d <= DASH.distance; d += 4) assert.ok(!isBlocked(town, start.x, start.y + d, R), `ทางใต้จุดเกิดว่างที่ +${d}`);
  const t0 = clockOf(room);
  await dash(room, a, 0, 1);
  room.advance(DASH.durationMs + 20);
  assert.ok(Math.abs(pa.y - (start.y + DASH.distance)) < 1e-6, `เมืองพุ่งเต็มระยะ y ${pa.y}`);
  assert.equal(pa.dashReadyAt, t0 + DASH.cooldownMs);
  const s1 = await dash(room, a, 0, -1);
  assert.deepEqual(await lastRejection(a, 1), { requestId: String(s1), reason: "dash-cooldown" });

  // ผนังหน้ากิลด์ (กล่องหลักของ guild-hall)
  const guild = TOWN_01.props.find((p) => p.id === "guild-hall")!;
  const c = propDefsOf(TOWN_01)["guild-hall"]!.colliders[0]!;
  assert.equal(c.shape, "rect");
  if (c.shape !== "rect") return;
  const wallY = guild.y + c.dy + c.h / 2;
  room.advance(DASH.cooldownMs);
  pa.x = guild.x;
  pa.y = wallY + R + 100;
  await dash(room, a, 0, -1);
  for (let i = 0; i < 5; i++) {
    room.advance(50);
    assert.ok(!overlaps(town, pa.x, pa.y), `จมในกิลด์ที่ (${pa.x}, ${pa.y.toFixed(2)})`);
  }
  assert.ok(Math.abs(pa.y - (wallY + R)) < 0.5, `หยุดชิดผนังที่ ${wallY + R} ได้ ${pa.y.toFixed(2)}`);

  // ประตูไปทุ่ง: ยืนที่จุดมาถึงแล้ว Dash ขึ้นเหนือเข้าวง
  const gate = TOWN_01.links!.find((l) => l.id === "meadow-gate")!;
  room.advance(DASH.cooldownMs);
  pa.x = gate.arrive!.x;
  pa.y = gate.arrive!.y;
  await dash(room, a, 0, -1);
  for (let i = 0; i < 5; i++) {
    room.advance(50);
    await new Promise((r) => setImmediate(r));
  }
  await until(() => tickets.length === 1, "ได้ตั๋วไปทุ่ง");
  assert.equal(tickets[0]!.toMapId, "meadow-01");
  assert.ok(Math.hypot(pa.x - gate.x, pa.y - gate.y) <= gate.radius, `หยุดในวงประตู (${pa.x}, ${pa.y.toFixed(1)})`);
  const at = { x: pa.x, y: pa.y };
  room.advance(Math.max(0, pa.dashReadyAt - clockOf(room)));
  assert.ok(clockOf(room) < tickets[0]!.expiresAt, "ยังถือตั๋วอยู่");
  const s2 = await dash(room, a, 0, 1);
  assert.deepEqual(await lastRejection(a, 2), { requestId: String(s2), reason: "dash-busy" });
  room.advance(100);
  assert.deepEqual({ x: pa.x, y: pa.y }, at, "ถือตั๋วแล้วไม่ขยับ");
});

// ------------------------------------------------------------------ Dash กับท่าตีของตัวเอง

test("Dash ตัดท่าตีของตัวเอง: ดาบกวาดที่ยังไม่ถึงจังหวะโดนถูกยกเลิก (ไม่ให้ระยะตียืดเพิ่มอีก 180 ด้วยการพุ่งเข้าหา) · ตีใหม่หลังพุ่งได้ปกติ", async () => {
  // สไลม์อยู่ห่าง 420: เกินระยะดาบกวาด (320 + ตัว 22) ถ้าพุ่งเข้าหาระหว่างเงื้อ ตอนโดนจะเหลือห่าง 240
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1420, y: 800 }], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, "key-dash-cancel", "A");
  const pa = me(room, a);
  const slime = room.monster("slime-1")!;
  const monsterHits = () => a.hits.filter((h) => h.targetKind === "monster");
  await sendAndWait(room, a, C2S.attack, { requestId: "sweep-then-dash", kind: "skill", skillId: "warrior.skill1", aimX: 1420, aimY: 800 });
  room.advance(50);
  await dash(room, a, 1, 0);
  room.advance(400);
  assert.ok(Math.abs(pa.x - (1000 + DASH.distance)) < 1e-6, "พุ่งเข้าหาเต็มระยะ");
  assert.equal(slime.state.hp, 120, "ดาบกวาดถูกยกเลิก ไม่โดนจากจุดที่พุ่งไปถึง");
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(monsterHits().length, 0);
  // หลังพุ่ง ตีปกติจากจุดใหม่ได้ทันที (ห่าง 240 ตีปกติไม่ถึง ใช้ดาบกวาดอีกครั้งไม่ได้เพราะคูลดาวน์สกิล จึงเดินเข้าไปตีปกติ)
  pa.x = slime.state.x - 60;
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId("after-dash"), kind: "basic", aimX: slime.state.x, aimY: slime.state.y });
  room.advance(450);
  await until(() => monsterHits().length === 1, "ตีปกติหลังพุ่งโดน");
  assert.ok(slime.state.hp < 120);
});
