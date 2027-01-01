// ทดสอบการเข้าห้อง หลุด ต่อใหม่ ตายแล้วฟื้น และห้องที่เดินเวลาจริง · เจ้าของไฟล์: ลูกทีม ก
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { bootFreePort } from "./boot-free-port.ts";
import { C2S, CLOSE_CODE_MOVED, FIRST_MAP, ROOM_FIELD, S2C, type TransferEvent } from "@upclass/shared";
import { DEATH } from "@upclass/shared/data/death.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { FIELD_SLIME_COUNT, SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { isBlocked, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createRng } from "@upclass/shared/rules/random.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import type { ServerServices } from "../../src/services.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { HUNT_ZONE, minHomeDistance } from "../../src/rooms/monsters.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { join, makeRoom, newRequestId, sendAndWait, sleep, standUp, until, watch, type TestPlayer } from "./helpers.ts";

let colyseus: ColyseusTestServer;
let services: ServerServices;

before(async () => {
  services = createMemoryServices();
  colyseus = await bootFreePort(createServer(services));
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
  // (ลูกทีม ก 14 ธ.ค. รอบ 19) ห้องว่างหลังนำตัวละครออก Colyseus ปิดห้องเอง (autoDispose) ภายในราว 1–3 วินาที
  // เข้าใหม่ด้วย joinById ช้ากว่านั้น (เครื่องหนักตอนรันเทสต์ทั้งชุด) = "room not found" สุ่มพัง · เกมจริงใช้ joinOrCreate สร้างห้องใหม่ได้
  // ลองแล้ว: รอ 3 วินาทีก่อนเข้าใหม่ พังทุกครั้ง · ปิด autoDispose ผ่าน (แบบเดียวกับ town-room.test.ts และ cross-room.test.ts)
  room.autoDispose = false;
  const a = await join(colyseus, room, "key-window-expire", "A");
  await earnAndMove(room, a);
  await room.settleSaves();
  const sid = a.sessionId;
  const left = { x: room.state.players.get(sid)!.x, y: room.state.players.get(sid)!.y };
  const token = a.sdk.reconnectionToken;
  await drop(a);
  await until(() => room.state.players.get(sid)?.disconnected === true, "หลุด");
  await until(() => !room.state.players.has(sid), "ครบ 1 วินาทีแล้วนำออก", 4000);
  await assert.rejects(colyseus.sdk.reconnect(token), "หมดเวลาแล้วต่อใหม่ไม่ได้");

  const again = await join(colyseus, room, "key-window-expire", "A");
  const s = room.state.players.get(again.sessionId)!;
  assert.deepEqual([s.level, s.exp], [1, 12], "ได้ EXP ที่บันทึกไว้");
  assert.notDeepEqual(left, { x: 1000, y: 800 }, "เดินออกจากจุดเกิดแล้ว");
  assert.deepEqual({ x: s.x, y: s.y }, left, "ยืนที่เดิมที่หลุดไป (G1.30)");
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

test("(G18.26) เข้าห้องซ้ำขณะหน้าเก่ายังเล่นอยู่: หน้าใหม่รับช่วงสถานะเดิม หน้าเก่าถูกตัดด้วย CLOSE_CODE_MOVED · ตรวจตัวเลือกตอนเข้า", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 } });
  const first = await join(colyseus, room, "key-duplicate-01", "A");
  await earnAndMove(room, first);
  const before = snapshot(room, first.sessionId);
  let closedWith: number | null = null;
  first.sdk.onLeave((code: number) => {
    closedWith = code;
  });
  const second = await join(colyseus, room, "key-duplicate-01", "A");
  assert.notEqual(second.sessionId, first.sessionId);
  assert.equal(room.state.players.size, 1, "เหลือตัวละครเดียว");
  assert.deepEqual(snapshot(room, second.sessionId), before, "รับสถานะเดิมทั้งหมด ไม่โหลดจากบันทึก");
  await until(() => closedWith !== null, "หน้าเก่าถูกตัด");
  assert.equal(closedWith, CLOSE_CODE_MOVED, "หน้าเก่าไม่ต่อใหม่เอง");
  await sleep(50);
  assert.equal(room.state.players.size, 1, "หน้าเก่าออกแล้วไม่ลบตัวละครของหน้าใหม่");
  assert.equal(room.state.players.get(second.sessionId)!.disconnected, false);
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

// (G3.7 เจ้าของสั่ง 25 ธ.ค.) เดิมฟื้นที่จุดเกิดของแมพเองใน 3 วินาที · ตอนนี้นอนจนเลือก ครบ 30 วินาที = กลับเมือง
test("ตายแล้วไม่ฟื้นเองในทุ่ง: ครบ 30 วินาทีได้ตั๋วกลับเมือง ไม่เสีย EXP (ต่ำกว่าเลเวล 50)", async () => {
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
  const transfers = transfersOf(a);
  room.advance(me.downAt + DEATH.autoTownMs - 50 - room.now);
  assert.deepEqual([me.hp, transfers.length], [0, 0], "ยังไม่ครบเวลา");
  room.advance(50);
  await until(() => transfers.length === 1, "ได้ตั๋ว");
  assert.equal(transfers[0]!.toMapId, TOWN_MAP_ID);
  assert.deepEqual([me.hp, me.maxHp, me.level, me.exp], [0, 100, 1, 0]);
});

function transfersOf(p: TestPlayer): TransferEvent[] {
  const got: TransferEvent[] = [];
  p.sdk.onMessage(S2C.transfer, (m: TransferEvent) => got.push(m));
  return got;
}

/** ทำให้ผู้เล่นที่ยืน (1050, 800) ล้ม: HP 10 บังคับท่าทุบ 14 ตีสไลม์ให้โกรธ แล้วเดินเวลาทีละรอบจน HP หมด คืนเวลาที่ล้ม */
async function knockDown(room: FieldRoom, p: TestPlayer): Promise<number> {
  const me = room.state.players.get(p.sessionId)!;
  me.hp = 10;
  room.monster("slime-1")!.attackCount = 2;
  await sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1100, aimY: 800 });
  for (let t = 0; t < 3000 && me.hp > 0; t += 50) room.advance(50);
  assert.equal(me.hp, 0, "HP หมดแล้ว");
  return room.now;
}

test("ล้มแล้วลุก: ตั้ง downAt ตอนล้ม upAt ตอนฟื้น ระหว่างท่าลุกเดินและตีไม่ได้ ครบเวลาแล้วได้", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1050, y: 800 } });
  const a = await join(colyseus, room, "key-getup-01", "A");
  const me = room.state.players.get(a.sessionId)!;
  assert.deepEqual([me.downAt, me.upAt], [0, 0], "เริ่มยืนอยู่ ยังไม่เคยลุก");

  const downAt = await knockDown(room, a);
  assert.deepEqual([me.downAt, me.upAt], [downAt, 0], "ล้มตอน HP หมด");
  await until(() => a.state.players.get(a.sessionId)?.downAt === downAt, "เครื่องผู้เล่นเห็นเวลาล้ม");

  // กดเดินค้างไว้ตั้งแต่ยังนอนอยู่
  await sendAndWait(room, a, C2S.input, { seq: 1, moveX: -1, moveY: 0 });
  room.advance(3000);
  assert.equal(me.hp, 0, "ไม่ฟื้นเอง");
  standUp(room, a);
  const upAt = room.now;
  assert.deepEqual([me.downAt, me.upAt, me.hp], [0, upAt, me.maxHp]);
  await until(() => a.state.players.get(a.sessionId)?.upAt === upAt, "เครื่องผู้เล่นเห็นเวลาลุก");

  const spot = [me.x, me.y];
  room.advance(PLAYER.getUpMs - 100);
  assert.deepEqual([me.x, me.y], spot, "ระหว่างลุกยังไม่เดิน แม้กดค้าง");
  await sendAndWait(room, a, C2S.attack, { requestId: "basic-while-up", kind: "basic", aimX: 1100, aimY: 800 });
  await sendAndWait(room, a, C2S.attack, { requestId: "skill-while-up", kind: "skill", skillId: "warrior.skill1", aimX: 1100, aimY: 800 });
  await until(() => a.rejected.filter((r) => r.reason === "getting-up").length === 2, "ได้คำปฏิเสธ getting-up");
  assert.deepEqual(
    a.rejected.filter((r) => r.reason === "getting-up").map((r) => r.requestId),
    ["basic-while-up", "skill-while-up"],
  );
  assert.ok(!a.actions.some((e) => e.requestId?.endsWith("-while-up")), "ไม่มีท่าเกิดขึ้นระหว่างลุก");

  room.advance(100);
  assert.equal(room.now, upAt + PLAYER.getUpMs);
  assert.ok(me.x < spot[0]!, `ลุกเสร็จแล้วเดินต่อทันที (x=${me.x})`);
  await sendAndWait(room, a, C2S.attack, { requestId: "after-up", kind: "basic", aimX: 1100, aimY: 800 });
  await until(() => a.actions.some((e) => e.requestId === "after-up"), "ลุกเสร็จแล้วตีได้");
  assert.ok(!a.rejected.some((r) => r.requestId === "after-up"));
});

test("ล้มหรือกำลังลุกแล้วหลุด: ต่อใหม่ตอนล้มเห็นเวลาล้มเดิม ครบเวลาเดิมแล้วไปเมือง · เปิดหน้าใหม่ตอนลุกได้ค่าลุกเดิม ไม่เริ่มนับใหม่", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1050, y: 800 } });
  const a = await join(colyseus, room, "key-getup-02", "A");
  const downAt = await knockDown(room, a);

  // ล้มอยู่แล้วหลุด ต่อกลับด้วยรหัสเดิม
  const token = a.sdk.reconnectionToken;
  await drop(a);
  await until(() => room.state.players.get(a.sessionId)?.disconnected === true, "หลุด");
  const back = watch(await colyseus.sdk.reconnect(token));
  await until(() => room.state.players.get(a.sessionId)?.disconnected === false, "กลับมาแล้ว");
  assert.equal(room.state.players.get(a.sessionId)!.downAt, downAt, "ยังล้มอยู่ เวลาล้มเดิม");
  await until(() => back.state?.players?.get(a.sessionId)?.downAt === downAt, "เครื่องที่กลับมาเห็นเวลาล้มเดิม");

  // (G3.7) ไม่เลือก: ไปเมืองเมื่อครบเวลาที่นับจากตอนล้ม ไม่ลุกฟรีในทุ่ง
  const transfers = transfersOf(back);
  room.advance(downAt + DEATH.autoTownMs - 50 - room.now);
  assert.equal(transfers.length, 0, "ยังไม่ครบเวลา");
  room.advance(50);
  await until(() => transfers.length === 1, "ได้ตั๋วไปเมือง");
  assert.deepEqual([transfers[0]!.toMapId, room.state.players.get(a.sessionId)!.hp], [TOWN_MAP_ID, 0]);

  // ลุกแล้วกำลังเล่นท่าลุก หลุดอีกครั้ง แล้วเปิดหน้าใหม่ (ไม่มีรหัสต่อใหม่) ด้วย playerKey เดิม
  (room as unknown as { exits: { cancel(playerId: string): void } }).exits.cancel(room.state.players.get(a.sessionId)!.id);
  standUp(room, a);
  const upAt = room.state.players.get(a.sessionId)!.upAt;
  assert.equal(upAt, room.now);
  await drop(back);
  await until(() => room.state.players.get(a.sessionId)?.disconnected === true, "หลุดอีกครั้ง");
  const fresh = await join(colyseus, room, "key-getup-02", "A");
  const s = room.state.players.get(fresh.sessionId)!;
  assert.deepEqual([s.downAt, s.upAt], [0, upAt], "ตัวใหม่รับเวลาลุกเดิม");
  await sendAndWait(room, fresh, C2S.attack, { requestId: "takeover-while-up", kind: "basic", aimX: 1100, aimY: 800 });
  await until(() => fresh.rejected.some((r) => r.requestId === "takeover-while-up"), "ยังอยู่ในท่าลุก");
  assert.equal(fresh.rejected.find((r) => r.requestId === "takeover-while-up")!.reason, "getting-up");
});

test("กลับเข้าเกมแล้วตำแหน่งในหน่วยความจำทับของ (กันพลาด): ต่อใหม่และเปิดหน้าใหม่ย้ายไปที่ว่างที่ใกล้สุด", async () => {
  const tree = { x: 1000, y: 800, r: 30 };
  const world: CollisionWorld = { width: FIRST_MAP.width, height: FIRST_MAP.height, circles: [tree], rects: [] };
  const { room } = await makeRoom(colyseus, { slimes: [], spawn: { x: 900, y: 800 }, collision: world });
  const R = PLAYER.bodyRadius;
  const nearTree = (x: number, y: number) => Math.hypot(x - tree.x, y - tree.y) <= tree.r + R + 16;

  // ต่อใหม่ด้วยรหัสเดิม
  const a = await join(colyseus, room, "key-unstick-01", "A");
  const token = a.sdk.reconnectionToken;
  await drop(a);
  await until(() => room.state.players.get(a.sessionId)?.disconnected === true, "หลุด");
  const st = room.state.players.get(a.sessionId)!;
  st.x = tree.x + 5; // จำลองว่าตำแหน่งที่จำไว้ไปทับต้นไม้
  st.y = tree.y;
  watch(await colyseus.sdk.reconnect(token));
  await until(() => st.disconnected === false, "กลับมาแล้ว");
  assert.ok(!isBlocked(world, st.x, st.y, R), `ต่อใหม่แล้วไม่ทับต้นไม้ (${st.x.toFixed(1)}, ${st.y.toFixed(1)})`);
  assert.ok(nearTree(st.x, st.y), "ย้ายไปแค่ที่ว่างข้าง ๆ ไม่ใช่กลับจุดเกิด");

  // เปิดหน้าใหม่ (ไม่มีรหัสต่อใหม่) รับช่วงตัวละคร
  const b = await join(colyseus, room, "key-unstick-02", "B");
  await drop(b);
  await until(() => room.state.players.get(b.sessionId)?.disconnected === true, "B หลุด");
  const old = room.state.players.get(b.sessionId)!;
  old.x = tree.x;
  old.y = tree.y - 10;
  const fresh = await join(colyseus, room, "key-unstick-02", "B");
  const s = room.state.players.get(fresh.sessionId)!;
  assert.ok(!isBlocked(world, s.x, s.y, R), `รับช่วงแล้วไม่ทับต้นไม้ (${s.x.toFixed(1)}, ${s.y.toFixed(1)})`);
  assert.ok(nearTree(s.x, s.y));
});

test("ห้องเดินเวลาจริงเมื่อเลือก legacy spawn: สไลม์ 9 ตัวอยู่ในเขตล่ากลางแมพ ห่างจุดเกิด และเวลาเซิร์ฟเวอร์เดิน", async () => {
  // บอสรองรายชั่วโมงโผล่ตอนรอบคำนวณแรก เครื่องช้าจึงนับได้ 25 ตัว · เทสต์นี้ดูเฉพาะมอนประจำทุ่ง
  configureFieldRoom({ random: createRng(42), questLevelBands: false, hourlyBoss: false });
  const room = (await colyseus.createRoom(ROOM_FIELD, {})) as unknown as FieldRoom;
  const a = await join(colyseus, room, "key-real-clock", "A");
  // (G6.3 แชมป์ 15 ธ.ค. แก้ตั้งใจ) ห้องจริงมีมอนทุ่งใบอ่อนอีก 15 ตัว (ตรวจใน test/youngleaf) · เทสต์นี้ตรวจเฉพาะสไลม์
  const slimes = [...room.state.monsters.values()].filter((m) => m.typeId === SLIME_LEAF.typeId);
  assert.equal(slimes.length, FIELD_SLIME_COUNT);
  assert.equal(room.state.monsters.size, FIELD_SLIME_COUNT + 15);
  const s = MEADOW_01.spawn;
  const w = SLIME_LEAF.wanderRadius;
  for (const m of slimes) {
    assert.equal(m.typeId, "slime.leaf");
    const home = room.monster(m.id)!.home;
    assert.ok(home.x >= HUNT_ZONE.x0 && home.x <= HUNT_ZONE.x1 && home.y >= HUNT_ZONE.y0 && home.y <= HUNT_ZONE.y1, `${m.id} บ้านอยู่ในเขตล่า`);
    assert.ok(Math.hypot(home.x - s.x, home.y - s.y) >= minHomeDistance(SLIME_LEAF), `${m.id} บ้านห่างจุดเกิดพอ`);
    // เวลาจริงเดินไปไม่กี่ร้อยมิลลิวินาที ยังอยู่แถวบ้าน
    assert.ok(m.x >= HUNT_ZONE.x0 - w && m.x <= HUNT_ZONE.x1 + w && m.y >= HUNT_ZONE.y0 - w && m.y <= HUNT_ZONE.y1 + w, `${m.id} อยู่ในเขตล่า`);
    assert.ok(Math.hypot(m.x - s.x, m.y - s.y) > s.clearRadius, `${m.id} ไม่เกิดทับลานจุดเกิดผู้เล่น`);
  }
  assert.ok(FIRST_MAP.width === MEADOW_01.width && FIRST_MAP.height === MEADOW_01.height);
  const t0 = a.state.serverTime;
  await sleep(300);
  await until(() => a.state.serverTime > t0 + 150, "เวลาเซิร์ฟเวอร์เดินตามรอบคำนวณ");
});
