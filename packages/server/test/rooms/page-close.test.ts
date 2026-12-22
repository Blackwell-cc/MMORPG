// (G18.30) ปิดหน้าเกม (C2S.closingPage): คนอื่นเห็นตัวหายทันที แต่ตัวละครเป็นแบบหลุดทุกอย่าง
// เซิร์ฟเวอร์ตัดซ็อกเก็ตเองและไม่รับข้อความอื่นจากซ็อกเก็ตนั้นอีก (กันตัวล่องหนที่ยังเดิน ตี เก็บของ)
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { CloseCode } from "colyseus";
import { C2S } from "@upclass/shared";
import { bootFreePort } from "./boot-free-port.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { join, makeRoom, newRequestId, sendAndWait, sleep, until, watch, type TestPlayer } from "./helpers.ts";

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

const snapshot = (room: FieldRoom, sid: string) => {
  const s = room.state.players.get(sid)!;
  return { id: s.id, level: s.level, exp: s.exp, x: s.x, y: s.y, hp: s.hp, downAt: s.downAt };
};

/** ส่ง "ปิดหน้า" แบบหน้าเกมจริง (SDK ไม่ต่อใหม่เอง เทสต์ต่อเองด้วยรหัสเดิม) · คืนรหัสที่เซิร์ฟเวอร์ใช้ปิด */
function closePage(p: TestPlayer): Promise<number> {
  (p.sdk as any).reconnection.enabled = false;
  const closed = new Promise<number>((resolve) => p.sdk.onLeave((code: number) => resolve(code)));
  p.sdk.send(C2S.closingPage);
  return closed;
}

test("closingPage: others stop seeing the body at once, the server drops the socket and ignores what that socket sends next", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 } });
  const a = await join(colyseus, room, "key-page-close-a", "A");
  const b = await join(colyseus, room, "key-page-close-b", "B");
  const before = snapshot(room, a.sessionId);
  const slimeHp = room.monster("slime-1")!.state.hp;
  const token = a.sdk.reconnectionToken;

  // แก้ไคลเอนต์ให้ส่ง "ปิดหน้า" แล้วเดิน ตี ต่อในทันที: ทุกข้อความหลังปิดหน้าต้องไม่มีผล
  (a.sdk as any).reconnection.enabled = false;
  let closedWith: number | undefined;
  a.sdk.onLeave((code: number) => (closedWith = code));
  a.sdk.send(C2S.closingPage);
  a.sdk.send(C2S.input, { seq: 1, moveX: 1, moveY: 0 });
  a.sdk.send(C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1100, aimY: 800 });

  await until(() => closedWith !== undefined, "เซิร์ฟเวอร์ตัดซ็อกเก็ตเอง (หน้าเกมไม่ได้สั่งออก)");
  assert.equal(closedWith, CloseCode.MAY_TRY_RECONNECT, "ตัดแบบหลุด ไม่ใช่ออกถาวร");
  const seat = room.state.players.get(a.sessionId)!;
  assert.equal(seat.pageClosed, true, "ซ่อนตัว");
  assert.equal(seat.disconnected, true, "เป็นแบบหลุดด้วย");
  await until(() => b.state.players.get(a.sessionId)?.pageClosed === true, "B ได้ยินว่า A ปิดหน้าแล้ว");
  for (let i = 0; i < 20; i++) room.advance(100);
  assert.deepEqual(snapshot(room, a.sessionId), before, "ไม่เดิน ไม่โดนตี ตำแหน่งและ HP เท่าเดิม");
  assert.equal(room.monster("slime-1")!.state.hp, slimeHp, "การตีที่ส่งตามมาไม่มีผล");
  assert.equal(b.actions.filter((e) => e.actorId === a.sessionId).length, 0, "B ไม่เห็นท่าตีของ A");

  // รีโหลดภายในเวลารอ: ต่อใหม่ด้วยรหัสเดิม ตัวกลับมาให้เห็นที่เดิม HP เดิม
  const back = watch(await colyseus.sdk.reconnect(token));
  assert.equal(back.sessionId, a.sessionId);
  await until(() => room.state.players.get(a.sessionId)?.disconnected === false, "กลับมาแล้ว");
  assert.equal(room.state.players.get(a.sessionId)!.pageClosed, false, "กลับมาแล้วเห็นตัวอีก");
  await until(() => b.state.players.get(a.sessionId)?.pageClosed === false, "B เห็น A อีกครั้ง");
  assert.deepEqual(snapshot(room, a.sessionId), before);
  await sendAndWait(room, back, C2S.input, { seq: 2, moveX: 1, moveY: 0 });
  room.advance(300);
  assert.ok(room.state.players.get(a.sessionId)!.x > before.x, "ซ็อกเก็ตใหม่เดินได้ตามปกติ");
});

test("closingPage while downed: coming back in another page (takeover) is still downed, not healed at spawn", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1050, y: 800 } });
  const a = await join(colyseus, room, "key-page-close-down", "A");
  const me = room.state.players.get(a.sessionId)!;
  me.hp = 10;
  room.monster("slime-1")!.attackCount = 2;
  await sendAndWait(room, a, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1100, aimY: 800 });
  for (let t = 0; t < 3000 && me.hp > 0; t += 50) room.advance(50);
  assert.equal(me.hp, 0, "ล้มแล้ว");
  const before = snapshot(room, a.sessionId);

  assert.equal(await closePage(a), CloseCode.MAY_TRY_RECONNECT);
  const fresh = await join(colyseus, room, "key-page-close-down", "A");
  const s = room.state.players.get(fresh.sessionId)!;
  assert.equal(room.state.players.size, 1, "ตัวละครเดียว");
  assert.deepEqual({ ...snapshot(room, fresh.sessionId) }, before, "ยังล้มอยู่ที่เดิม HP 0 เวลาล้มเดิม");
  assert.deepEqual([s.pageClosed, s.disconnected], [false, false], "รับช่วงแล้วเห็นตัวอีก");
});

test("closingPage then the wait runs out: the character leaves the room once (one drop, one leave)", async () => {
  const { room } = await makeRoom(colyseus, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 }, reconnectWindowSeconds: 1 });
  room.autoDispose = false;
  const calls = { drop: 0, leave: 0 };
  const onDrop = room.onDrop.bind(room);
  const onLeave = room.onLeave.bind(room);
  room.onDrop = (c) => (calls.drop++, onDrop(c));
  room.onLeave = (c) => (calls.leave++, onLeave(c));
  const a = await join(colyseus, room, "key-page-close-expire", "A");
  const sid = a.sessionId;
  await closePage(a);
  await until(() => !room.state.players.has(sid), "ครบเวลารอแล้วนำออก", 4000);
  await sleep(200);
  assert.deepEqual(calls, { drop: 1, leave: 1 });
  // ส่งปิดหน้าซ้ำจากซ็อกเก็ตที่ถูกตัดแล้วไม่ได้ (ปิดแล้ว) · เข้าใหม่ได้ตามปกติ
  const again = await join(colyseus, room, "key-page-close-expire", "A");
  assert.equal(room.state.players.get(again.sessionId)!.pageClosed, false);
});
