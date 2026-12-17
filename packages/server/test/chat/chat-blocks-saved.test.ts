// บล็อกแชตบันทึกถาวร (G11.39 · แชมป์ ทีม E 17 ธ.ค. 2026) · ChatService ต่อ ChatBlockStore (ตาราง chat_blocks รุ่น 11)
// ใช้ที่บันทึกในหน่วยความจำ (ผลเหมือน SQLite ตาม friend-ledger.test.ts) · ห้องปลอมไม่มีเครือข่าย
import assert from "node:assert/strict";
import { test } from "node:test";
import { S2C, type ChatBlocksEvent, type ChatEvent } from "@upclass/shared";
import { ChatService, resetChatService, type ChatRoomLink, type ChatSeat } from "../../src/chat/chat-service.ts";
import { chatBlockStore, type ChatBlockStore } from "../../src/social/chat-block-store.ts";
import { LIVE_CHAT_BLOCKS } from "../../src/social/social-service.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";

interface Sent {
  sessionId: string;
  type: string;
  payload: unknown;
}

function fakeRoom(roomId: string, seats: ChatSeat[]) {
  const sent: Sent[] = [];
  const link: ChatRoomLink = { roomId, seats: () => seats, send: (sessionId, type, payload) => sent.push({ sessionId, type, payload }) };
  const got = <T>(sessionId: string, type: string) => sent.filter((s) => s.sessionId === sessionId && s.type === type).map((s) => s.payload as T);
  return { link, chats: (sid: string) => got<ChatEvent>(sid, S2C.chat), blocks: (sid: string) => got<ChatBlocksEvent>(sid, S2C.chatBlocks) };
}

async function world() {
  const services = createMemoryServices();
  const ids: Record<string, string> = {};
  for (const name of ["Aster", "Rin", "Mali"]) ids[name] = (await services.save.loadOrCreatePlayer(`k-${name}`, name)).playerId;
  const store = chatBlockStore({ ledger: services.friends, now: () => 50 })!;
  const seats = [
    { sessionId: "sa", playerId: ids.Aster!, name: "Aster", disconnected: false },
    { sessionId: "sc", playerId: ids.Rin!, name: "Rin", disconnected: false },
  ];
  const open = (blocks: () => ChatBlockStore | undefined = () => store) => {
    const service = new ChatService({ blocks });
    const room = fakeRoom("town", seats);
    service.addRoom(room.link);
    return { service, room };
  };
  return { services, ids, store, open };
}

const settle = () => new Promise((r) => setImmediate(r));

test("บล็อกบันทึกถาวร: บล็อกแล้วเปิดบริการใหม่ (ปิดเปิดเซิร์ฟเวอร์) ยังบล็อก · ขอรายชื่อรอโหลดก่อนตอบ · ข้อความคนที่บล็อกไม่ถึง · ปลดแล้วหายจากที่บันทึก", async () => {
  const w = await world();
  const first = w.open();
  await first.service.handleBlock(first.room.link, "sa", { requestId: "k1", playerId: w.ids.Rin, block: true });
  assert.deepEqual(first.room.blocks("sa").at(-1), { requestId: "k1", ok: true, blocked: [{ playerId: w.ids.Rin, name: "Rin" }] });
  assert.deepEqual(await w.store.load(w.ids.Aster!), [{ playerId: w.ids.Rin, name: "Rin", at: 50 }]);

  const second = w.open();
  await second.service.handleSync(second.room.link, "sa");
  assert.deepEqual(second.room.blocks("sa").at(-1), { blocked: [{ playerId: w.ids.Rin, name: "Rin" }] }, "เปิดใหม่ รายชื่อมาจากที่บันทึก");
  second.service.handleSend(second.room.link, "sc", { requestId: "m1", channel: "world", text: "ขายของ" });
  assert.equal(second.room.chats("sa").length, 0, "คนที่บล็อกไม่ได้รับ");
  assert.equal(second.room.chats("sc").length, 1);
  assert.equal(second.service.isBlocked(w.ids.Aster!, w.ids.Rin!), true);

  await second.service.handleBlock(second.room.link, "sa", { requestId: "k2", playerId: w.ids.Rin, block: false });
  assert.deepEqual(second.room.blocks("sa").at(-1), { requestId: "k2", ok: true, blocked: [] });
  assert.deepEqual(await w.store.load(w.ids.Aster!), []);
  await second.service.handleBlock(second.room.link, "sa", { requestId: "k3", playerId: w.ids.Rin, block: false });
  assert.equal(second.room.blocks("sa").at(-1)?.ok, true, "ปลดซ้ำ = สำเร็จ");
});

test("ยังไม่โหลด: isBlocked เริ่มโหลดแล้วตอบจากที่มี (false) · โหลดเสร็จตอบ true (บริการเพื่อนถามซ้ำทุกรอบ)", async () => {
  const w = await world();
  await w.services.friends!.setBlock(w.ids.Aster!, w.ids.Rin!, true, 10);
  const { service } = w.open();
  assert.equal(service.isBlocked(w.ids.Aster!, w.ids.Rin!), false);
  await settle();
  assert.equal(service.isBlocked(w.ids.Aster!, w.ids.Rin!), true);
  assert.equal(service.isBlocked(w.ids.Rin!, w.ids.Aster!), false, "ทิศเดียว");
});

test("บล็อกด้วยรหัสคนที่ไม่อยู่ในห้อง (เพื่อนออฟไลน์): ที่บันทึกรู้จัก = สำเร็จ ชื่อจากที่บันทึก · ไม่มีจริง = unknown-player · บล็อกซ้ำไม่เขียนซ้ำ", async () => {
  const w = await world();
  const { service, room } = w.open();
  await service.handleBlock(room.link, "sa", { requestId: "k1", playerId: w.ids.Mali, block: true });
  assert.deepEqual(room.blocks("sa").at(-1), { requestId: "k1", ok: true, blocked: [{ playerId: w.ids.Mali, name: "Mali" }] });
  await service.handleBlock(room.link, "sa", { requestId: "k2", playerId: "nobody", block: true });
  assert.equal(room.blocks("sa").at(-1)?.reason, "unknown-player");
  await service.handleBlock(room.link, "sa", { requestId: "k3", playerId: w.ids.Mali, block: true });
  assert.deepEqual(room.blocks("sa").at(-1), { requestId: "k3", ok: true, blocked: [{ playerId: w.ids.Mali, name: "Mali" }] });
  assert.equal((await w.store.load(w.ids.Aster!)).length, 1);
});

test("เขียนที่บันทึกพลาด = server-error รายชื่อไม่เปลี่ยน · ส่งเพดาน 200 ไปกับทุกการบล็อก (ตัดคนเก่าในรายการเดียวกัน)", async () => {
  const w = await world();
  const calls: Array<[string, string, boolean, number | undefined]> = [];
  let fail = true;
  const spy: ChatBlockStore = {
    load: (id) => w.store.load(id),
    set: async (a, b, on, keep) => {
      calls.push([a, b, on, keep]);
      if (fail) throw new Error("ดิสก์เต็ม");
      return w.store.set(a, b, on, keep);
    },
  };
  const { service, room } = w.open(() => spy);
  const errors: unknown[] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => errors.push(args);
  try {
    await service.handleBlock(room.link, "sa", { requestId: "k1", playerId: w.ids.Rin, block: true });
  } finally {
    console.error = original;
  }
  assert.deepEqual(room.blocks("sa").at(-1), { requestId: "k1", ok: false, reason: "server-error", blocked: [] });
  assert.equal(service.isBlocked(w.ids.Aster!, w.ids.Rin!), false);
  assert.equal(errors.length, 1);
  fail = false;
  await service.handleBlock(room.link, "sa", { requestId: "k2", playerId: w.ids.Rin, block: true });
  assert.equal(room.blocks("sa").at(-1)?.ok, true);
  assert.deepEqual(calls, [
    [w.ids.Aster, w.ids.Rin, true, 200],
    [w.ids.Aster, w.ids.Rin, true, 200],
  ]);
});

test("บริการเพื่อนกลางถามบล็อกจากแชตกลาง (LIVE_CHAT_BLOCKS) · ไม่มีที่บันทึก = หน่วยความจำอย่างเดียวเหมือนเดิม", async () => {
  const w = await world();
  await w.services.friends!.setBlock(w.ids.Rin!, w.ids.Aster!, true, 10);
  resetChatService(new ChatService({ blocks: () => w.store }));
  LIVE_CHAT_BLOCKS.isBlocked(w.ids.Rin!, w.ids.Aster!);
  await settle();
  assert.equal(LIVE_CHAT_BLOCKS.isBlocked(w.ids.Rin!, w.ids.Aster!), true);
  assert.equal(LIVE_CHAT_BLOCKS.isBlocked(w.ids.Aster!, w.ids.Rin!), false);

  const plain = w.open(() => undefined);
  plain.service.handleBlock(plain.room.link, "sa", { requestId: "k", playerId: w.ids.Rin, block: true });
  assert.equal(plain.room.blocks("sa").at(-1)?.ok, true, "ไม่มีที่บันทึก ตอบทันทีไม่ต้องรอ");
  resetChatService();
});

test("รหัสเดิมส่งซ้ำพร้อมกัน (ต่อใหม่ก่อนได้คำตอบ) เขียนที่บันทึกครั้งเดียว ทั้งบล็อกและปลด · ทั้งสองครั้งตอบสำเร็จ รายชื่อเดียวกัน", async () => {
  const w = await world();
  const writes: Array<[string, boolean]> = [];
  const spy: ChatBlockStore = {
    load: (id) => w.store.load(id),
    set: (a, b, on, keep) => {
      writes.push([b, on]);
      return w.store.set(a, b, on, keep);
    },
  };
  const { service, room } = w.open(() => spy);
  const block = { requestId: "same-1", playerId: w.ids.Rin, block: true };
  await Promise.all([service.handleBlock(room.link, "sa", block), service.handleBlock(room.link, "sa", block)]);
  const unblock = { requestId: "same-2", playerId: w.ids.Rin, block: false };
  await Promise.all([service.handleBlock(room.link, "sa", unblock), service.handleBlock(room.link, "sa", unblock)]);
  await service.handleBlock(room.link, "sa", unblock);
  assert.deepEqual(writes, [
    [w.ids.Rin, true],
    [w.ids.Rin, false],
  ]);
  const replies = room.blocks("sa");
  assert.deepEqual(replies.slice(0, 2), [
    { requestId: "same-1", ok: true, blocked: [{ playerId: w.ids.Rin, name: "Rin" }] },
    { requestId: "same-1", ok: true, blocked: [{ playerId: w.ids.Rin, name: "Rin" }] },
  ]);
  assert.deepEqual(replies.slice(2).map((r) => [r.requestId, r.ok, r.blocked.length]), [
    ["same-2", true, 0],
    ["same-2", true, 0],
    ["same-2", true, 0],
  ]);
});

test("ขอรายชื่อหลังเข้าห้องใหม่ (chatSync) อ่านจากที่บันทึกทุกครั้ง ไม่ตอบจากหน่วยความจำเก่า", async () => {
  const w = await world();
  const { service, room } = w.open();
  await service.handleSync(room.link, "sa");
  assert.deepEqual(room.blocks("sa").at(-1), { blocked: [] });
  // ที่บันทึกเปลี่ยนนอกบริการนี้ (เซิร์ฟเวอร์อื่นหรือแก้มือ) แล้วผู้เล่นเข้าห้องใหม่
  await w.store.set(w.ids.Aster!, w.ids.Mali!, true);
  await service.handleSync(room.link, "sa");
  assert.deepEqual(room.blocks("sa").at(-1), { blocked: [{ playerId: w.ids.Mali, name: "Mali" }] });
  assert.equal(service.isBlocked(w.ids.Aster!, w.ids.Mali!), true);
});

test("โหลดรายชื่อจากที่บันทึกไม่ได้ = บล็อก/ปลดตอบ server-error ไม่เขียนทับ · โหลดได้แล้วทำงานต่อ", async () => {
  const w = await world();
  let down = true;
  let writes = 0;
  const flaky: ChatBlockStore = {
    load: async (id) => {
      if (down) throw new Error("ฐานข้อมูลล็อก");
      return w.store.load(id);
    },
    set: (a, b, on, keep) => {
      writes++;
      return w.store.set(a, b, on, keep);
    },
  };
  const { service, room } = w.open(() => flaky);
  const original = console.error;
  console.error = () => undefined;
  try {
    await service.handleBlock(room.link, "sa", { requestId: "k1", playerId: w.ids.Rin, block: true });
  } finally {
    console.error = original;
  }
  assert.equal(room.blocks("sa").at(-1)?.reason, "server-error");
  assert.equal(writes, 0);
  down = false;
  await service.handleBlock(room.link, "sa", { requestId: "k2", playerId: w.ids.Rin, block: true });
  assert.equal(room.blocks("sa").at(-1)?.ok, true);
  assert.equal(writes, 1);
});
