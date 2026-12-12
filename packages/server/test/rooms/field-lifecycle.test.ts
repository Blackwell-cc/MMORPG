// ทดสอบการเข้าห้อง หลุด ต่อใหม่ ตายแล้วฟื้น และห้องที่เดินเวลาจริง · เจ้าของไฟล์: ลูกทีม ก
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { boot, type ColyseusTestServer } from "@colyseus/testing";
import { C2S, FIRST_MAP, ROOM_FIELD } from "@upclass/shared";
import { FIELD_SLIME_COUNT } from "@upclass/shared/data/slime.ts";
import { createRng } from "@upclass/shared/rules/random.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import type { ServerServices } from "../../src/services.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { join, makeRoom, newRequestId, sendAndWait, sleep, until, watch, type TestPlayer } from "./helpers.ts";

let colyseus: ColyseusTestServer;
let services: ServerServices;

before(async () => {
  services = createMemoryServices();
  colyseus = await boot(createServer(services));
});
afterEach(async () => {
  resetFieldRoomConfig();
  await colyseus.cleanup();
});
after(async () => {
  await colyseus.shutdown();
});

/** ฆ่าสไลม์ตัวแรก (5 ฮิต) และเดินไปทางขวาครึ่งวินาที ให้ผู้เล่นมี EXP และตำแหน่งใหม่ */
async function earnAndMove(room: FieldRoom, p: TestPlayer) {
  for (let i = 0; i < 5; i++) {
    await sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1100, aimY: 800 });
    room.advance(450);
  }
  await until(() => p.rewards.length === 1, "ได้ EXP");
  await sendAndWait(room, p, C2S.input, { seq: 1, moveX: 0, moveY: -1 });
  room.advance(500);
  await sendAndWait(room, p, C2S.input, { seq: 2, moveX: 0, moveY: 0 });
}

async function drop(p: TestPlayer) {
  (p.sdk as any).reconnection.enabled = false;
  await p.sdk.leave(false);
}

const snapshot = (room: FieldRoom, sid: string) => {
  const s = room.state.players.get(sid)!;
  return { id: s.id, level: s.level, exp: s.exp, x: s.x, y: s.y, hp: s.hp };
};

test("หลุดแล้วกลับภายในเวลารอ สถานะเดิม คนอื่นเห็นว่าหลุดอยู่ (เกณฑ์ 6 ฝั่งห้อง)", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, "key-reconnect-a", "A");
  const b = await join(colyseus, room, "key-reconnect-b", "B");
  await earnAndMove(room, a);
  const before = snapshot(room, a.sessionId);
  assert.equal(before.exp, 12);

  const token = a.sdk.reconnectionToken;
  await drop(a);
  await until(() => room.state.players.get(a.sessionId)?.disconnected === true, "เซิร์ฟเวอร์ทำเครื่องหมายว่าหลุด");
  await until(() => b.state.players.get(a.sessionId)?.disconnected === true, "B เห็นว่า A หลุด");
  room.advance(2000);
  assert.deepEqual(snapshot(room, a.sessionId), before, "ระหว่างหลุด ตัวละครอยู่ที่เดิม ไม่เดิน ไม่โดนตี");

  const back = watch(await colyseus.sdk.reconnect(token));
  assert.equal(back.sessionId, a.sessionId, "กลับมาด้วยรหัสห้องเดิม");
  await until(() => room.state.players.get(a.sessionId)?.disconnected === false, "กลับมาแล้วเครื่องหมายหลุดหาย");
  assert.deepEqual(snapshot(room, a.sessionId), before, "เลเวล EXP ตำแหน่ง และ HP เท่าเดิม");
  assert.equal(room.state.players.size, 2, "ไม่มีตัวละครซ้ำ");
  await until(() => back.state?.players?.get(a.sessionId)?.exp === 12, "เครื่องที่กลับมาเห็นสถานะเดิม");
});

test("หลุดเกินเวลารอ ตัวละครออกจากห้อง เข้าใหม่แล้วได้ความคืบหน้าที่บันทึกไว้", async () => {
  const { room } = await makeRoom(colyseus, {
    slimes: [{ x: 1100, y: 800 }],
    spawn: { x: 1000, y: 800 },
    reconnectWindowSeconds: 1,
  });
  const a = await join(colyseus, room, "key-window-expire", "A");
  await earnAndMove(room, a);
  await room.settleSaves();
  const sid = a.sessionId;
  const token = a.sdk.reconnectionToken;
  await drop(a);
  await until(() => room.state.players.get(sid)?.disconnected === true, "หลุด");
  await until(() => !room.state.players.has(sid), "ครบ 1 วินาทีแล้วนำออก", 4000);
  await assert.rejects(colyseus.sdk.reconnect(token), "หมดเวลาแล้วต่อใหม่ไม่ได้");

  const again = await join(colyseus, room, "key-window-expire", "A");
  const s = room.state.players.get(again.sessionId)!;
  assert.deepEqual([s.level, s.exp], [1, 12], "ได้ EXP ที่บันทึกไว้");
  assert.deepEqual([s.x, s.y], [1000, 800], "เกิดที่จุดเกิด");
});

test("หลุดแล้วเปิดหน้าเกมใหม่ (ไม่มีรหัสต่อใหม่) ด้วย playerKey เดิม ได้ตัวละครเดิม ไม่ซ้ำ", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, "key-takeover-01", "A");
  await earnAndMove(room, a);
  const before = snapshot(room, a.sessionId);
  const oldSid = a.sessionId;
  const oldToken = a.sdk.reconnectionToken;
  await drop(a);
  await until(() => room.state.players.get(oldSid)?.disconnected === true, "หลุด");

  const fresh = await join(colyseus, room, "key-takeover-01", "A");
  assert.notEqual(fresh.sessionId, oldSid);
  assert.equal(room.state.players.size, 1, "เหลือตัวละครเดียว");
  assert.deepEqual(snapshot(room, fresh.sessionId), before, "รับสถานะเดิมทั้งหมด");
  assert.equal(room.state.players.get(fresh.sessionId)!.disconnected, false);
  await assert.rejects(colyseus.sdk.reconnect(oldToken), "รหัสต่อใหม่ของตัวเก่าใช้ไม่ได้แล้ว");

  // EXP ยังต่อจากค่าเดิม: ฆ่าตัวที่เกิดใหม่แล้วได้ 24 รวม
  room.advance(8000);
  for (let i = 0; i < 5; i++) {
    const m = room.monster("slime-1")!.state;
    await sendAndWait(room, fresh, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: m.x, aimY: m.y });
    room.advance(450);
  }
  await until(() => fresh.rewards.length === 1, "ได้รางวัลในตัวใหม่");
  assert.equal(fresh.rewards[0]!.exp, 24);
});

test("เข้าห้องซ้ำขณะยังเล่นอยู่ถูกปฏิเสธ และตรวจตัวเลือกตอนเข้า", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  await join(colyseus, room, "key-duplicate-01", "A");
  await assert.rejects(join(colyseus, room, "key-duplicate-01", "A"), /already-playing/);
  await assert.rejects(join(colyseus, room, "short", "A"), /bad-player-key/);
  await assert.rejects(join(colyseus, room, "x".repeat(65), "A"), /bad-player-key/);
  await assert.rejects(join(colyseus, room, "key-name-too-long", "ชื่อยาวเกินสิบหกตัวอักษร"), /name-too-long/);
  const ok = await join(colyseus, room, "key-name-trimmed", "  Mint  ");
  assert.equal(room.state.players.get(ok.sessionId)!.name, "Mint");
  assert.equal(room.state.players.size, 2);
});

test("ปิดห้องขณะยังมีผู้เล่นอยู่ (เช่นปิดเซิร์ฟเวอร์) ไม่มีข้อผิดพลาดค้าง และนำตัวละครออก", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 1000, y: 800 } });
  await join(colyseus, room, "key-room-closing", "A");
  const unhandled: unknown[] = [];
  const onUnhandled = (reason: unknown) => unhandled.push(reason);
  process.on("unhandledRejection", onUnhandled);
  try {
    // ทางเดียวกับตอนปิดเซิร์ฟเวอร์จริง: ปิดแบบไม่ได้ตั้งใจออก ห้องจึงเรียก onDrop ขณะกำลังปิด
    room.onBeforeShutdown();
    await until(() => room.state.players.size === 0, "ตัวละครออกจากห้องที่กำลังปิด");
    await sleep(50);
  } finally {
    process.off("unhandledRejection", onUnhandled);
  }
  assert.deepEqual(unhandled, []);
  assert.equal(room.state.players.size, 0);
});

test("ตายแล้วฟื้นที่จุดเกิดหลัง 3 วินาที ไม่เสีย EXP (วง 1 ตายไม่มีโทษ)", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1050, y: 800 } });
  const a = await join(colyseus, room, "key-death-01", "A");
  const me = room.state.players.get(a.sessionId)!;
  me.hp = 10;
  room.monster("slime-1")!.attackCount = 2; // บังคับให้ท่าถัดไปเป็นท่าทุบ 14 (ท่าที่ 3 ของวง ชน ชน ทุบ)
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1100, aimY: 800 });
  room.advance(1000);
  assert.equal(me.hp, 0, "โดนท่าทุบจน HP หมด");
  await until(() => a.hits.some((h) => h.targetKind === "player" && h.killed), "ได้ผลว่าตาย");
  await sendAndWait(room, a, C2S.attack, { requestId: "while-dead", kind: "basic", aimX: 1100, aimY: 800 });
  await until(() => a.rejected.some((r) => r.requestId === "while-dead" && r.reason === "dead"), "ตายแล้วตีไม่ได้");
  room.advance(3000);
  assert.deepEqual([me.hp, me.maxHp, me.x, me.y, me.level, me.exp], [100, 100, 1050, 800, 1, 0]);
});

test("ห้องที่เดินเวลาเอง (แบบเปิดเล่นจริง): สไลม์ 9 ตัวกระจายทั่วแมพ และเวลาเซิร์ฟเวอร์เดิน", async () => {
  configureFieldRoom({ random: createRng(42) });
  const room = (await colyseus.createRoom(ROOM_FIELD, {})) as unknown as FieldRoom;
  const a = await join(colyseus, room, "key-real-clock", "A");
  assert.equal(room.state.monsters.size, FIELD_SLIME_COUNT);
  const center = { x: FIRST_MAP.width / 2, y: FIRST_MAP.height / 2 };
  for (const m of room.state.monsters.values()) {
    assert.equal(m.typeId, "slime.leaf");
    assert.ok(m.x > 0 && m.x < FIRST_MAP.width && m.y > 0 && m.y < FIRST_MAP.height, `${m.id} อยู่ในแมพ`);
    assert.ok(Math.hypot(m.x - center.x, m.y - center.y) > 300, `${m.id} ไม่เกิดทับจุดเกิดผู้เล่น`);
  }
  const t0 = a.state.serverTime;
  await sleep(300);
  await until(() => a.state.serverTime > t0 + 150, "เวลาเซิร์ฟเวอร์เดินตามรอบคำนวณ");
});
