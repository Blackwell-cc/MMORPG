// ฝากทั้งหมด / เบิกทั้งหมด (N19): ตรรกะล้วน + คิวใน StorageControl ที่ต่อกับเซิร์ฟเวอร์จำลอง (FakeStorage) · will 14 ธ.ค. 2026
// ย้ายครบ · หยุดที่คลังเต็ม (นับบางส่วน) · หยุดที่กระเป๋าเต็ม · ไม่มีอะไรให้ย้าย · ปิดหน้าต่างกลางคัน · สถานะเปลี่ยนระหว่างทาง · ต่อใหม่ไม่ส่งซ้ำ
// ข้อความไทยเป็นของชั่วคราว รอเจ้าของอนุมัติ (TH.storage.bulk)
import { itemWeight } from "@upclass/shared/rules/bag-weight.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ItemStack, StorageSnapshot } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { STORAGE_NPC_ID } from "@upclass/shared/data/storage.ts";
import { FakeStorage } from "../src/fake/fake-storage.ts";
import { bulkCount, bulkSummary, depositable, planBulkStep } from "../src/logic/storage-bulk.ts";
import { TH } from "../src/logic/text-th.ts";
import type { StorageResult } from "../src/net/shop-protocol.ts";
import { BULK_RESENDS, StorageControl, type StorageView } from "../src/scenes/storage-control.ts";

const JELLY = ITEM.slimeJelly;
const SWORD = ITEM.travelerSword;
const SHIELD = ITEM.travelerShield;
const POTION = ITEM.hpPotionS;
const B = TH.storage.bulk;
const snap = (stacks: StorageSnapshot["stacks"], maxSlots = 4): StorageSnapshot => ({ maxSlots, stacks });
const st = (stackId: string, itemTypeId: string, qty = 1, locked = false): ItemStack => ({ stackId, itemTypeId, qty, ...(locked ? { locked: true } : {}) });

// ---------- ตรรกะล้วน ----------

test("ของที่ฝากทั้งหมดได้: ข้ามเงินและกองล็อกเหมือนคลิกทีละกอง · นับกองที่ย้ายได้", () => {
  const bag = [st("a", JELLY, 5), st("w", ITEM.coin, 9), st("l", POTION, 2, true), st("b", SWORD)];
  assert.deepEqual(depositable(bag).map((l) => l.stackId), ["a", "b"]);
  assert.equal(bulkCount("deposit", bag, snap([])), 2);
  assert.equal(bulkCount("withdraw", bag, snap([{ slot: 1, itemTypeId: JELLY, qty: 1 }])), 1);
  assert.equal(bulkCount("withdraw", bag, snap([])), 0);
});

test("ขั้นถัดไป: ฝาก = กองแรกที่ฝากได้ทั้งกอง · เบิก = ช่องเลขน้อยสุด · หมด = done · ที่ไม่พอ = stop", () => {
  const bag = [st("w", ITEM.coin, 9), st("a", JELLY, 5), st("b", SWORD)];
  assert.deepEqual(planBulkStep("deposit", bag, snap([]), 200), { move: { kind: "deposit", stackId: "a", itemTypeId: JELLY, qty: 5 } });
  assert.deepEqual(planBulkStep("deposit", [bag[0]!], snap([]), 200), { done: true });
  const full = snap([0, 1, 2, 3].map((slot) => ({ slot, itemTypeId: SHIELD, qty: 1 })));
  assert.deepEqual(planBulkStep("deposit", bag, full, 200), { stop: "storage-full" });
  const store = snap([{ slot: 3, itemTypeId: JELLY, qty: 4 }, { slot: 1, itemTypeId: SWORD, qty: 1 }]);
  assert.deepEqual(planBulkStep("withdraw", [], store, 200), { move: { kind: "withdraw", slot: 1, itemTypeId: SWORD, qty: 1 } });
  assert.deepEqual(planBulkStep("withdraw", [], snap([]), 200), { done: true });
  assert.deepEqual(planBulkStep("withdraw", [st("x", POTION), st("y", ITEM.mpPotionM)], store, 2), { stop: "bag-full" });
});

test("ข้อความสรุป: ครบ · ย้ายไม่ได้เลย (ไม่ใช่ 0 จาก N) · ได้บางส่วน X จาก N · ไม่มีอะไรให้ย้าย", () => {
  assert.equal(bulkSummary(B, "deposit", 3, 3), B.depositDone(3));
  assert.equal(bulkSummary(B, "withdraw", 2, 2), B.withdrawDone(2));
  assert.equal(bulkSummary(B, "deposit", 0, 4, "คลังเต็ม"), B.nothing("deposit", "คลังเต็ม"));
  assert.doesNotMatch(bulkSummary(B, "deposit", 0, 4, "คลังเต็ม"), /0 จาก/);
  assert.equal(bulkSummary(B, "withdraw", 2, 5, "กระเป๋าเต็ม"), B.partial("withdraw", 2, 5, "กระเป๋าเต็ม"));
  assert.match(bulkSummary(B, "withdraw", 2, 5, "กระเป๋าเต็ม"), /2 จาก 5/);
  assert.equal(bulkSummary(B, "deposit", 0, 0), B.nothingToMove("deposit"));
});

// ---------- คิวใน StorageControl ----------

interface RigOptions {
  bag: ItemStack[];
  /** คลังจำลองของ "เซิร์ฟเวอร์" (จำนวนช่อง) */
  slots?: number;
  /** ความจุกระเป๋าที่ "เซิร์ฟเวอร์" ตัดสิน และที่เครื่องผู้เล่นทายไว้ */
  serverBagCap?: number;
  clientBagCap?: number;
  connected?: boolean;
}

/** เซิร์ฟเวอร์จำลองต่อกับ StorageControl: คำขอเข้ากล่องส่ง · deliver() ส่งผลกลับทีละอัน (กระเป๋าและคลังทั้งใบ) */
function rig(o: RigOptions) {
  const serverBag = new Map(o.bag.map((s) => [s.stackId, { ...s }]));
  const clientBag = new Map(o.bag.map((s) => [s.stackId, { ...s }]));
  const server = new FakeStorage(o.serverBagCap ?? 5250, o.slots ?? 4);
  const outbox: Array<ReturnType<FakeStorage["handle"]>> = [];
  const sent: Array<{ type: string; requestId: string }> = [];
  const notices: Array<{ text: string; tone: string }> = [];
  const views: StorageView[] = [];
  let n = 0;
  const reply = (kind: "deposit" | "withdraw", msg: Record<string, unknown>) => {
    sent.push({ type: kind, requestId: String(msg.requestId) });
    const a = server.handle(kind, msg, serverBag);
    outbox.push(a);
    return true;
  };
  const link = {
    status: o.connected === false ? "connecting" : "connected",
    sendStorageDeposit: (m: Record<string, unknown>) => reply("deposit", m),
    sendStorageWithdraw: (m: Record<string, unknown>) => reply("withdraw", m),
  };
  const ctl = new StorageControl({
    link: link as never,
    hud: { notice: (text: string, tone: string) => notices.push({ text, tone }) } as never,
    newRequestId: () => `r${++n}`,
    applyInventory: (s) => {
      clientBag.clear();
      for (const x of s.stacks) clientBag.set(x.stackId, { ...x });
    },
    bagLines: () => [...clientBag.values()],
    bagCapacity: o.clientBagCap ?? 5250,
  });
  ctl.onChange((v) => views.push(v));
  ctl.onInteraction({ requestId: "t", targetId: STORAGE_NPC_ID, kind: "talk", storage: server.snapshot() });
  /** ส่งผลที่ค้างอยู่ 1 อัน (ถ้ามี) */
  const deliver = () => {
    const a = outbox.shift();
    // กระเป๋าและคลังเป็นของตอนส่งผลถึงเครื่องผู้เล่น (ไม่ใช่ตอนรับคำขอ): ระหว่างรอ ของอาจเปลี่ยนได้
    if (a) ctl.onResult({ ...a, inventory: { stacks: [...serverBag.values()].map((s) => ({ ...s })) }, storage: server.snapshot() } as StorageResult);
    return a !== undefined;
  };
  const drain = () => {
    let guard = 0;
    while (outbox.length > 0 && guard++ < 50) {
      assert.ok(outbox.length <= 1, "ไม่ส่งคำขอซ้อนกัน");
      deliver();
    }
  };
  return { ctl, server, serverBag, clientBag, outbox, sent, notices, views, deliver, drain };
}

test("ฝากทั้งหมด: ส่งทีละกอง (ไม่ซ้อน) เรียงตามกระเป๋า · ข้ามเงินกับกองล็อก · จบแจ้งสรุปครั้งเดียว · ปุ่ม/คลิกเดี่ยวถูกกันระหว่างวิ่ง", () => {
  const r = rig({ bag: [st("w", ITEM.coin, 9), st("a", JELLY, 5), st("l", POTION, 2, true), st("b", SWORD), st("c", SHIELD)] });
  assert.equal(r.ctl.startBulk("deposit"), true);
  assert.equal(r.outbox.length, 1, "ส่งกองแรกกองเดียว");
  assert.deepEqual(r.views.at(-1)!.bulk, { kind: "deposit", done: 0, total: 3 });
  assert.equal(r.views.at(-1)!.busy, true);
  assert.equal(r.ctl.requestDeposit("b", 1), false, "คลิกเดี่ยวกลางทางถูกกัน");
  assert.equal(r.ctl.startBulk("withdraw"), false, "เริ่มซ้อนไม่ได้");
  r.deliver();
  assert.deepEqual(r.views.at(-1)!.bulk, { kind: "deposit", done: 1, total: 3 });
  assert.equal(r.outbox.length, 1);
  r.drain();
  assert.deepEqual(r.sent.map((s) => s.type), ["deposit", "deposit", "deposit"]);
  assert.equal(new Set(r.sent.map((s) => s.requestId)).size, 3, "รหัสใหม่ทุกคำขอ");
  assert.deepEqual(r.server.snapshot().stacks.map((s) => s.itemTypeId), [JELLY, SWORD, SHIELD]);
  assert.deepEqual([...r.clientBag.keys()].sort(), ["l", "w"], "เหลือเงินกับกองล็อก");
  assert.deepEqual(r.notices, [{ text: B.depositDone(3), tone: "good" }], "แจ้งครั้งเดียว ไม่แจ้งทีละกอง");
  assert.equal(r.views.at(-1)!.bulk, undefined);
  assert.equal(r.ctl.bulkRunning, false);
});

test("เบิกทั้งหมด: ทุกช่องตามเลขช่อง รวมกองเดิมในกระเป๋า · คลังว่าง", () => {
  const r = rig({ bag: [st("a", JELLY, 5), st("b", SWORD), st("c", SHIELD)] });
  for (const id of ["a", "b", "c"]) r.server.handle("deposit", { requestId: `seed-${id}`, stackId: id, qty: id === "a" ? 5 : 1 }, r.serverBag);
  r.clientBag.clear();
  r.ctl.onInteraction({ requestId: "t2", targetId: STORAGE_NPC_ID, kind: "talk", storage: r.server.snapshot() });
  r.serverBag.set("j", st("j", JELLY, 10));
  r.clientBag.set("j", st("j", JELLY, 10));
  assert.equal(r.ctl.startBulk("withdraw"), true);
  r.drain();
  assert.deepEqual(r.server.snapshot().stacks, []);
  assert.deepEqual(r.sent.map((s) => s.type), ["withdraw", "withdraw", "withdraw"]);
  assert.deepEqual([...r.clientBag.values()].map((s) => [s.itemTypeId, s.qty]).sort(), [[JELLY, 15], [SHIELD, 1], [SWORD, 1]].sort());
  assert.deepEqual(r.notices.at(-1), { text: B.withdrawDone(3), tone: "good" });
});

test("คลังเต็มกลางทาง: หยุดที่กองแรกที่ใส่ไม่ได้ · แจ้ง X จาก N + เหตุ · ไม่ลองซ้ำ", () => {
  const r = rig({ bag: [st("a", SWORD), st("b", SHIELD), st("c", JELLY, 4)], slots: 2 });
  r.ctl.startBulk("deposit");
  r.drain();
  assert.equal(r.sent.length, 2, "ส่งแค่ 2 กองที่ใส่ได้");
  assert.deepEqual(r.notices, [{ text: B.partial("deposit", 2, 3, TH.storage.reasons["storage-full"]!), tone: "warn" }]);
  assert.deepEqual([...r.clientBag.keys()], ["c"]);
  assert.equal(r.ctl.bulkRunning, false);
});

test("G8.13 หน้าต่างบังข้อความกลางจอ: ผลฝาก/ถอนทั้งหมดส่งไปให้หน้าต่างแสดงที่ฝั่งของงานนั้น · คลังเต็ม = ฝั่งกระเป๋า · กระเป๋าเต็ม = ฝั่งคลัง · ข้อความใหม่ได้ id ใหม่", () => {
  const r = rig({ bag: [st("a", SWORD), st("b", SHIELD), st("c", JELLY, 4)], slots: 2 });
  r.ctl.startBulk("deposit");
  r.drain();
  const full = r.views.at(-1)!.message!;
  assert.deepEqual({ text: full.text, warn: full.warn, side: full.side }, { text: B.partial("deposit", 2, 3, TH.storage.reasons["storage-full"]!), warn: true, side: "bag" });
  const a = rig({ bag: [st("a", SWORD), st("p", POTION)], clientBagCap: 1, serverBagCap: 1 });
  a.server.handle("deposit", { requestId: "s-a", stackId: "a", qty: 1 }, a.serverBag);
  a.clientBag.clear();
  a.clientBag.set("p", st("p", POTION));
  a.ctl.onInteraction({ requestId: "t2", targetId: STORAGE_NPC_ID, kind: "talk", storage: a.server.snapshot() });
  a.ctl.startBulk("withdraw");
  a.drain();
  const bagFull = a.views.at(-1)!.message!;
  assert.deepEqual({ text: bagFull.text, warn: bagFull.warn, side: bagFull.side }, { text: B.nothing("withdraw", TH.storage.reasons["bag-full"]!), warn: true, side: "storage" });
  a.ctl.startBulk("withdraw");
  assert.ok(a.views.at(-1)!.message!.id > bagFull.id, "กดซ้ำ = ข้อความใหม่ หน้าต่างแสดงอีกรอบ");
});

test("คลังเต็มตั้งแต่กองแรก: บอกว่าฝากไม่ได้เลย (ไม่ใช่ 0 จาก N) · ไม่ส่งอะไร", () => {
  const r = rig({ bag: [st("a", SWORD)], slots: 1 });
  r.server.handle("deposit", { requestId: "seed", stackId: "a", qty: 1 }, r.serverBag);
  r.serverBag.set("n", st("n", SHIELD));
  r.clientBag.clear();
  r.clientBag.set("n", st("n", SHIELD));
  r.ctl.onInteraction({ requestId: "t2", targetId: STORAGE_NPC_ID, kind: "talk", storage: r.server.snapshot() });
  r.sent.length = 0;
  r.ctl.startBulk("deposit");
  assert.equal(r.sent.length, 0);
  assert.deepEqual(r.notices.at(-1), { text: B.nothing("deposit", TH.storage.reasons["storage-full"]!), tone: "warn" });
});

test("กระเป๋าเต็ม: เครื่องทายแล้วหยุดก่อนส่ง · หรือเซิร์ฟเวอร์ตอบ bag-full กลางทาง = หยุดทันที แจ้งบางส่วน", () => {
  // ทายเอง: เหลือที่พอดีดาบเล่มเดียว → เบิกได้ 1 กอง แล้วหยุด
  const ONE_SWORD = itemWeight(POTION) + itemWeight(SWORD);
  const a = rig({ bag: [st("a", SWORD), st("b", SHIELD), st("c", JELLY, 4), st("p", POTION)], clientBagCap: ONE_SWORD, serverBagCap: ONE_SWORD });
  for (const [id, q] of [["a", 1], ["b", 1], ["c", 4]] as const) a.server.handle("deposit", { requestId: `s-${id}`, stackId: id, qty: q }, a.serverBag);
  a.clientBag.clear();
  a.clientBag.set("p", st("p", POTION));
  a.ctl.onInteraction({ requestId: "t2", targetId: STORAGE_NPC_ID, kind: "talk", storage: a.server.snapshot() });
  a.sent.length = 0;
  a.ctl.startBulk("withdraw");
  a.drain();
  assert.equal(a.sent.length, 1);
  assert.deepEqual(a.notices.at(-1), { text: B.partial("withdraw", 1, 3, TH.storage.reasons["bag-full"]!), tone: "warn" });
  assert.equal(a.server.snapshot().stacks.length, 2, "ที่เหลือยังอยู่ในคลัง ไม่หาย ไม่ซ้ำ");
  // เซิร์ฟเวอร์ตัดสิน: เครื่องทายว่าไม่เต็ม แต่เซิร์ฟเวอร์ตอบ bag-full ที่คำขอแรก
  const b = rig({ bag: [st("a", SWORD), st("p", POTION)], serverBagCap: 1, clientBagCap: 5250 });
  b.server.handle("deposit", { requestId: "s", stackId: "a", qty: 1 }, b.serverBag);
  b.ctl.onInteraction({ requestId: "t2", targetId: STORAGE_NPC_ID, kind: "talk", storage: b.server.snapshot() });
  b.sent.length = 0;
  b.ctl.startBulk("withdraw");
  b.drain();
  assert.equal(b.sent.length, 1, "หยุดที่คำขอแรกที่ไม่สำเร็จ ไม่ลองซ้ำเป็นวง");
  assert.deepEqual(b.notices.at(-1), { text: B.nothing("withdraw", TH.storage.reasons["bag-full"]!), tone: "warn" });
  assert.equal(b.server.snapshot().stacks.length, 1);
});

test("ไม่มีอะไรให้ย้าย: ปุ่มไม่ทำงาน แจ้งข้อความเดียว ไม่ส่งอะไร", () => {
  const r = rig({ bag: [st("w", ITEM.coin, 9), st("l", POTION, 2, true)] });
  assert.equal(r.ctl.startBulk("deposit"), false);
  assert.equal(r.ctl.startBulk("withdraw"), false);
  assert.deepEqual(r.notices.map((n) => n.text), [B.nothingToMove("deposit"), B.nothingToMove("withdraw")]);
  assert.equal(r.sent.length, 0);
  const off = rig({ bag: [st("a", JELLY, 2)], connected: false });
  assert.equal(off.ctl.startBulk("deposit"), false);
  assert.equal(off.notices.at(-1)!.text, TH.notConnected);
});

test("ปิดหน้าต่าง/เดินห่างกลางทาง: หยุดคิว ไม่ส่งกองที่เหลือ · กองที่ส่งไปแล้วได้ผลตามปกติ ไม่ซ้ำไม่หาย", () => {
  const r = rig({ bag: [st("a", SWORD), st("b", SHIELD), st("c", JELLY, 4)] });
  r.ctl.startBulk("deposit");
  r.deliver();
  assert.equal(r.sent.length, 2, "ส่งไป 2 กอง (กองที่ 2 รอผลอยู่)");
  r.ctl.cancelBulk();
  assert.equal(r.ctl.bulkRunning, false);
  assert.deepEqual(r.notices.at(-1), { text: B.partial("deposit", 1, 3, B.cancelled), tone: "warn" });
  r.drain();
  assert.equal(r.sent.length, 2, "หลังยกเลิกไม่ส่งเพิ่ม");
  assert.deepEqual(r.server.snapshot().stacks.map((s) => s.itemTypeId), [SWORD, SHIELD]);
  assert.deepEqual([...r.clientBag.keys()], ["c"]);
  // ยกเลิกตอนยังไม่ได้ส่ง/ไม่มีคิว = เงียบ
  const idle = rig({ bag: [st("a", SWORD)] });
  idle.ctl.cancelBulk();
  assert.equal(idle.notices.length, 0);
  // ย้ายห้อง: หยุดเช่นกัน
  const moved = rig({ bag: [st("a", SWORD), st("b", SHIELD)] });
  moved.ctl.startBulk("deposit");
  moved.ctl.onRoomChanged();
  assert.equal(moved.ctl.bulkRunning, false);
});

test("สถานะเปลี่ยนระหว่างทาง: คิดใหม่จากกระเป๋า/คลังล่าสุดทุกขั้น · ของใหม่ที่เพิ่งได้ถูกฝากด้วย · กองที่หายไปแล้วไม่ถูกส่ง", () => {
  const r = rig({ bag: [st("a", SWORD), st("b", SHIELD), st("c", JELLY, 4)] });
  r.ctl.startBulk("deposit");
  // ระหว่างรอผลกองแรก: กอง b ถูกใช้ทิ้งไป (หาย) และเก็บของใหม่ n ได้
  r.serverBag.delete("b");
  r.serverBag.set("n", st("n", POTION, 3));
  r.deliver();
  r.drain();
  assert.deepEqual(r.sent.map((s) => s.type), ["deposit", "deposit", "deposit"]);
  assert.deepEqual(r.server.snapshot().stacks.map((s) => s.itemTypeId).sort(), [JELLY, POTION, SWORD].sort(), "b หายไปไม่ถูกส่ง · n ถูกฝากด้วย");
  assert.deepEqual([...r.clientBag.keys()], []);
  assert.deepEqual(r.notices, [{ text: B.depositDone(3), tone: "good" }]);
});

test("ต่อใหม่กลางคิว: ส่งซ้ำคำขอเดิมด้วยรหัสเดิม · ผลซ้ำไม่ทำให้คิวส่งกองถัดไปสองครั้ง · ไม่ฝากซ้ำ", () => {
  const r = rig({ bag: [st("a", SWORD), st("b", SHIELD), st("c", JELLY, 4)] });
  r.ctl.startBulk("deposit");
  r.ctl.resend();
  assert.equal(r.sent.length, 2);
  assert.equal(r.sent[0]!.requestId, r.sent[1]!.requestId, "ซ้ำด้วยรหัสเดิม");
  assert.equal(r.outbox.length, 2);
  r.deliver();
  r.deliver();
  assert.equal(r.sent.length, 3, "ผลซ้ำไม่ก่อคำขอเพิ่ม: ส่งกองถัดไปกองเดียว");
  r.drain();
  assert.equal(new Set(r.sent.map((s) => s.requestId)).size, 3);
  assert.equal(r.server.snapshot().stacks.length, 3);
  assert.deepEqual(r.notices, [{ text: B.depositDone(3), tone: "good" }]);
});

test("ปฏิเสธก่อนตัดสิน/หมดเวลากลางคิว: หยุดพร้อมเหตุ ไม่ส่งต่อ", () => {
  const r = rig({ bag: [st("a", SWORD), st("b", SHIELD)] });
  r.ctl.startBulk("deposit");
  assert.equal(r.ctl.onRejected({ requestId: r.sent[0]!.requestId, reason: "storage-unavailable" }), true);
  assert.equal(r.ctl.bulkRunning, false);
  assert.deepEqual(r.notices.at(-1), { text: B.nothing("deposit", TH.storage.reasons["storage-unavailable"]!), tone: "warn" });
  assert.equal(r.sent.length, 1);
  const t = rig({ bag: [st("a", SWORD), st("b", SHIELD)] });
  t.ctl.startBulk("deposit");
  // (G18.15) หมดเวลา = ส่งรหัสเดิมซ้ำได้ BULK_RESENDS ครั้ง ไม่มีคำตอบเลยจึงหยุด · ไม่ส่งกองถัดไป
  let clock = performance.now();
  for (let i = 0; i <= BULK_RESENDS; i++) t.ctl.expire((clock += 60_000));
  assert.equal(t.ctl.bulkRunning, false);
  assert.deepEqual(t.notices.at(-1), { text: B.nothing("deposit", TH.requestTimeout), tone: "warn" });
  assert.equal(t.sent.length, 1 + BULK_RESENDS);
  assert.ok(t.sent.every((s) => s.requestId === t.sent[0]!.requestId));
});

// ---------- (G18.15 แชมป์ 17 ธ.ค.) คำตอบช้ากว่าเวลารอ (เซิร์ฟเวอร์ทดสอบโหลดหนัก) ----------
// e2e town 8k: กองแรกตอบช้ากว่า TUNING.pendingTimeoutMs → คิวเคยจบทันทีที่ 0 กอง แล้วคำตอบที่มาช้ายังย้ายกองนั้น
// ผลที่เห็น: ย้ายได้ 1 จาก 28 แล้วหยุด (e2e รอกระเป๋าว่าง 60 วินาที) · ตอนนี้: ส่งคำขอเดิมซ้ำด้วยรหัสเดิม (เซิร์ฟเวอร์ไม่ย้ายซ้ำ) แล้วเดินต่อ

test("G18.15 ฝากทั้งหมด: กองแรกตอบช้ากว่าเวลารอ = ส่งรหัสเดิมซ้ำ ไม่หยุดคิว · คำตอบเดิมที่มาช้าพาคิวเดินต่อจนครบ · ไม่ย้ายซ้ำ", () => {
  const bag = Array.from({ length: 5 }, (_, i) => st(`j${i}`, JELLY, i + 1));
  const r = rig({ bag, slots: 40 });
  assert.equal(r.ctl.startBulk("deposit"), true);
  assert.equal(r.sent.length, 1);
  // ยังไม่ได้คำตอบ เวลาผ่านเกินเวลารอ
  r.ctl.expire(performance.now() + 10_000);
  assert.equal(r.ctl.bulkRunning, true, "คิวยังวิ่ง ไม่จบเพราะหมดเวลาครั้งเดียว");
  assert.deepEqual(r.sent.map((s) => s.requestId), ["r1", "r1"], "ส่งคำขอเดิมซ้ำด้วยรหัสเดิม");
  assert.deepEqual(r.notices, [], "ยังไม่แจ้งหมดเวลา");
  // คำตอบแรก (ช้า) มาถึง → กองถัดไป · คำตอบซ้ำของรหัสเดิมไม่นับซ้ำ
  r.deliver();
  r.deliver();
  r.drain();
  assert.equal(r.ctl.bulkRunning, false);
  assert.deepEqual([...r.clientBag.keys()], [], "กระเป๋าว่าง");
  assert.deepEqual(r.server.snapshot().stacks.map((s) => [s.itemTypeId, s.qty]), [[JELLY, 15]], "ฝากครบทุกชิ้น ไม่ซ้ำ ไม่หาย");
  assert.deepEqual(r.notices, [{ text: B.depositDone(5), tone: "good" }]);
});

test("G18.15 ฝากทั้งหมด: ไม่มีคำตอบเลยหลังส่งซ้ำครบจำนวน = หยุดแจ้งหมดเวลาครั้งเดียว · คำตอบที่มาทีหลังยังอัปเดตกระเป๋า", () => {
  const r = rig({ bag: [st("a", JELLY, 2), st("b", SWORD)], slots: 40 });
  r.ctl.startBulk("deposit");
  let t = performance.now();
  for (let i = 0; i < 10 && r.ctl.bulkRunning; i++) r.ctl.expire((t += 10_000));
  assert.equal(r.ctl.bulkRunning, false, "เลิกรอในที่สุด ไม่ค้างตลอดไป");
  assert.equal(r.sent.length, 1 + BULK_RESENDS, "ส่งซ้ำจำนวนจำกัด");
  assert.ok(r.sent.every((s) => s.requestId === "r1"), "ซ้ำด้วยรหัสเดิมเท่านั้น");
  assert.deepEqual(r.notices, [{ text: B.nothing("deposit", TH.requestTimeout), tone: "warn" }]);
  while (r.deliver());
  assert.deepEqual([...r.clientBag.keys()], ["b"], "คำตอบที่มาช้าแทนที่กระเป๋า (กอง a ฝากแล้ว)");
  assert.equal(r.notices.length, 1, "ไม่แจ้งเพิ่ม");
});
