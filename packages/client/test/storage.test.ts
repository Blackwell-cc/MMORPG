// คลัง (N10) ฝั่งเครื่องผู้เล่น: ตรรกะล้วน · StorageControl (รหัสคำขอ ดับเบิลคลิก ผลซ้ำ) · โหมดจำลองกติกาเดียวกับเซิร์ฟเวอร์ · will 14 ธ.ค. 2026
// หน้าต่างและข้อความไทยเป็นของชั่วคราว รอภาพจาก Codex และเจ้าของอนุมัติคำ · จำนวนช่องมาจากค่าคงที่กลาง (ทดสอบไม่พิมพ์ตัวเลขช่องเอง)
import { itemWeight } from "@upclass/shared/rules/bag-weight.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import type { InteractionEvent, InventorySnapshot, ItemStack, StorageSnapshot } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { STORAGE_NPC_ID, STORAGE_SLOTS } from "@upclass/shared/data/storage.ts";
import { FakeLink } from "../src/fake/fake-link.ts";
import { FakeStorage } from "../src/fake/fake-storage.ts";
import { depositCheck, depositFits, depositLimit, depositVerdict, moveModeOf, moveQty, storageCells, typedQty, usedStorageSlots, withdrawFits, withdrawLimit } from "../src/logic/storage.ts";
import { TH } from "../src/logic/text-th.ts";
import { StorageControl } from "../src/scenes/storage-control.ts";
import type { StorageResult } from "../src/net/shop-protocol.ts";

const JELLY = ITEM.slimeJelly; // กองละ 99
const SWORD = ITEM.travelerSword; // ซ้อนไม่ได้
const snap = (stacks: StorageSnapshot["stacks"], maxSlots = 4): StorageSnapshot => ({ maxSlots, stacks });

// ---------- ตรรกะล้วน ----------

test("ของที่ย้ายได้: เงินและกองล็อกฝากไม่ได้ · กองปกติได้", () => {
  assert.equal(depositCheck({ stackId: "wallet", itemTypeId: ITEM.coin }), "wallet");
  assert.equal(depositCheck({ stackId: "a", itemTypeId: JELLY, locked: true }), "locked");
  assert.equal(depositCheck({ stackId: "a", itemTypeId: JELLY }), "ok");
  assert.equal(depositVerdict(snap([]), { stackId: "w", itemTypeId: ITEM.coin }, 1), "wallet");
});

test("ช่องคลังมาจากเซิร์ฟเวอร์: ใช้ maxSlots ที่ส่งมา ไม่ใช่ตัวเลขของฝั่งผู้เล่น · ช่องว่าง = undefined", () => {
  const cells = storageCells(snap([{ slot: 2, itemTypeId: JELLY, qty: 5 }], 7));
  assert.equal(cells.length, 7);
  assert.deepEqual(cells.map((c) => c?.slot), [undefined, undefined, 2, undefined, undefined, undefined, undefined]);
  assert.equal(usedStorageSlots(snap([{ slot: 0, itemTypeId: JELLY, qty: 1 }])), 1);
  assert.equal(storageCells({ maxSlots: STORAGE_SLOTS, stacks: [] }).length, STORAGE_SLOTS);
});

test("G7.162 how much a click moves: the whole stack, or half with odd stacks rounded up", () => {
  assert.deepEqual([1, 2, 3, 30, 99, 100].map((n) => moveQty(n)), [1, 2, 3, 30, 99, 100]);
  assert.deepEqual([1, 2, 3, 30, 99, 100].map((n) => moveQty(n, "half")), [1, 1, 2, 15, 50, 50]);
  // ครึ่งซ้ำ ๆ จนหมดกอง ไม่ค้างเศษและไม่เกิน
  let left = 9999, moved = 0;
  while (left > 0) { const n = moveQty(left, "half"); moved += n; left -= n; }
  assert.deepEqual([left, moved], [0, 9999]);
});

test("G7.162 keys win over the chosen button: Shift = half, Ctrl = type an amount", () => {
  assert.deepEqual([{}, { shiftKey: true }, { ctrlKey: true }, { ctrlKey: true, shiftKey: true }].map((e) => moveModeOf(e)), ["all", "half", "ask", "ask"]);
  assert.equal(moveModeOf({}, "half"), "half");
  assert.equal(moveModeOf({ shiftKey: true }, "ask"), "half");
});

test("G7.162 the most that can move and why: what the stack has, room in the storage, weight the bag can take", () => {
  assert.deepEqual(depositLimit(snap([]), { itemTypeId: JELLY, qty: 40 }), { max: 40, why: "have" });
  const tight = snap([0, 1, 2].map((slot) => ({ slot, itemTypeId: SWORD, qty: 1 })).concat([{ slot: 3, itemTypeId: JELLY, qty: 90 }] as never[]));
  assert.deepEqual(depositLimit(tight, { itemTypeId: JELLY, qty: 40 }), { max: 9, why: "storage" });
  assert.deepEqual(depositLimit(tight, { itemTypeId: JELLY, qty: 9 }), { max: 9, why: "have" }, "พอดีที่ว่าง = ไม่ถูกบีบ");
  assert.deepEqual(depositLimit(tight, { itemTypeId: SWORD, qty: 1 }), { max: 0, why: "storage" });
  // ตรงกับกติกาวางของจริงทุกจำนวน (เซิร์ฟเวอร์ใช้ planDeposit ตัวเดียวกัน)
  for (const s of [snap([]), tight, snap([{ slot: 0, itemTypeId: JELLY, qty: 98 }, { slot: 2, itemTypeId: JELLY, qty: 99 }])])
    for (const qty of [1, 9, 10, 99, 100, 250, 400]) {
      const { max } = depositLimit(s, { itemTypeId: JELLY, qty });
      assert.ok(max === 0 || depositFits(s, JELLY, max), `${max} ลงได้`);
      if (max < qty) assert.equal(depositFits(s, JELLY, max + 1), false, `${max + 1} ลงไม่ได้`);
    }
  const bag = [{ stackId: "a", itemTypeId: JELLY, qty: 10 }], each = itemWeight(JELLY);
  assert.deepEqual(withdrawLimit(bag, each * 15, { itemTypeId: JELLY, qty: 50 }), { max: 5, why: "bag" });
  assert.deepEqual(withdrawLimit(bag, each * 60, { itemTypeId: JELLY, qty: 50 }), { max: 50, why: "have" });
  assert.deepEqual(withdrawLimit(bag, each * 5, { itemTypeId: JELLY, qty: 50 }), { max: 0, why: "bag" }, "หนักเกินอยู่แล้ว");
});

test("G7.162 typed amounts: digits only, Thai digits too, too many is cut down at once", () => {
  assert.deepEqual(typedQty("37", 100), { text: "37", over: false });
  assert.deepEqual(typedQty("๓๗", 100), { text: "37", over: false });
  assert.deepEqual(typedQty("a3-7.", 100), { text: "37", over: false });
  assert.deepEqual(typedQty("100", 100), { text: "100", over: false });
  assert.deepEqual(typedQty("101", 100), { text: "100", over: true });
  assert.deepEqual(typedQty("", 100), { text: "", over: false }, "ลบหมดเพื่อพิมพ์ใหม่ได้");
});

test("คลังเต็ม: ฝากไม่ได้เมื่อไม่มีช่องว่างและรวมช่องเดิมไม่ได้ · รวมช่องเดิมได้ยังฝากได้ · ซ้อนไม่ได้ต้องการช่องละชิ้น", () => {
  const full = snap([0, 1, 2, 3].map((slot) => ({ slot, itemTypeId: SWORD, qty: 1 })));
  assert.equal(depositFits(full, SWORD, 1), false);
  assert.equal(depositFits(full, JELLY, 1), false);
  assert.equal(depositVerdict(full, { stackId: "a", itemTypeId: JELLY }, 1), "storage-full");
  const room = snap([0, 1, 2].map((slot) => ({ slot, itemTypeId: SWORD, qty: 1 })).concat([{ slot: 3, itemTypeId: JELLY, qty: 90 }] as never[]));
  assert.equal(depositFits(room, JELLY, 9), true, "90 + 9 = 99 พอดีกอง");
  assert.equal(depositFits(room, JELLY, 10), false, "เกินกอง ต้องมีช่องใหม่");
  assert.equal(depositFits(snap([]), SWORD, 5), false, "5 ชิ้นที่ซ้อนไม่ได้ ต้อง 5 ช่อง มีแค่ 4");
  assert.equal(depositFits(snap([]), SWORD, 4), true);
  assert.equal(depositFits(snap([]), JELLY, 0), false);
});

test("(G7.3) กระเป๋าเต็มน้ำหนัก: ถอนได้เท่าที่ความจุ WT รับไหว · เงินไม่มีน้ำหนัก", () => {
  const bag = [{ stackId: "a", itemTypeId: SWORD, qty: 1 }, { stackId: "b", itemTypeId: ITEM.hpPotionS, qty: 1 }, { stackId: "wallet", itemTypeId: ITEM.coin, qty: 9 }];
  const load = itemWeight(SWORD) + itemWeight(ITEM.hpPotionS);
  assert.equal(withdrawFits(bag, load + 5 * itemWeight(JELLY), JELLY, 5), true);
  assert.equal(withdrawFits(bag, load + 5 * itemWeight(JELLY), JELLY, 6), false);
  assert.equal(withdrawFits(bag, load - 1, JELLY, 1), false, "หนักเกินอยู่แล้ว");
});

// ---------- StorageControl ----------

function harness(opts: { connected?: boolean; capacity?: number } = {}) {
  const sent: Array<{ type: string; msg: Record<string, unknown> }> = [];
  const notices: Array<{ text: string; tone: string }> = [];
  const applied: InventorySnapshot[] = [];
  const views: number[] = [];
  const bag = [
    { stackId: "j1", itemTypeId: JELLY, qty: 30 },
    { stackId: "s1", itemTypeId: SWORD, qty: 1 },
    { stackId: "l1", itemTypeId: ITEM.hpPotionS, qty: 3, locked: true },
    { stackId: "wallet", itemTypeId: ITEM.coin, qty: 50 },
  ];
  let n = 0;
  const link = {
    status: opts.connected === false ? "connecting" : "connected",
    sendStorageDeposit: (msg: Record<string, unknown>) => (sent.push({ type: "deposit", msg }), true),
    sendStorageWithdraw: (msg: Record<string, unknown>) => (sent.push({ type: "withdraw", msg }), true),
  };
  const ctl = new StorageControl({
    link: link as never,
    hud: { notice: (text: string, tone: string) => notices.push({ text, tone }) } as never,
    newRequestId: () => `r${++n}`,
    applyInventory: (s) => applied.push(s),
    bagLines: () => bag,
    bagCapacity: opts.capacity ?? 5250,
  });
  ctl.onChange((v) => views.push(v.storage.stacks.length));
  const talk: InteractionEvent = { requestId: "t", targetId: STORAGE_NPC_ID, kind: "talk", storage: { maxSlots: 4, stacks: [{ slot: 0, itemTypeId: JELLY, qty: 10 }] } };
  ctl.onInteraction(talk);
  return { ctl, sent, notices, applied, views };
}
const result = (over: Partial<StorageResult> & { requestId: string }): StorageResult => ({
  ok: true, kind: "deposit", itemTypeId: JELLY, qty: 5, inventory: { stacks: [] }, storage: { maxSlots: 4, stacks: [] }, ...over,
});

test("คุยกับเจ้าหน้าที่คลัง: เก็บของในคลังจากเซิร์ฟเวอร์ · การคุยอื่น (ไม่มี storage) ไม่ใช่เรื่องของคลัง", () => {
  const h = harness();
  assert.deepEqual(h.ctl.current, { maxSlots: 4, stacks: [{ slot: 0, itemTypeId: JELLY, qty: 10 }] });
  assert.equal(h.ctl.onInteraction({ requestId: "x", targetId: "guild-clerk", kind: "talk" }), false);
});

test("ส่งฝาก: ครั้งละ 1 คำขอ (ดับเบิลคลิกไม่ย้ายสองครั้ง) · ส่ง npcId ของเจ้าหน้าที่ · จำนวนถูกบีบให้ไม่เกินที่มี", () => {
  const h = harness();
  assert.equal(h.ctl.requestDeposit("j1", 999), true);
  assert.equal(h.ctl.requestDeposit("j1", 30), false, "ดับเบิลคลิก: มีคำขอค้าง");
  assert.equal(h.ctl.requestWithdraw(0, 1), false, "มีคำขอค้าง");
  assert.deepEqual(h.sent, [{ type: "deposit", msg: { requestId: "r1", npcId: STORAGE_NPC_ID, stackId: "j1", qty: 30 } }]);
  assert.equal(h.ctl.busy, true);
});

test("ส่งไม่ได้: กองไม่มี · เงิน · กองล็อก · คลังเต็ม · ไม่ได้เชื่อมต่อ · บอกเหตุที่ผู้เล่นควรรู้", () => {
  const h = harness();
  assert.equal(h.ctl.requestDeposit("nope", 1), false);
  assert.equal(h.ctl.requestDeposit("wallet", 1), false);
  assert.equal(h.notices.at(-1)!.text, TH.storage.wallet);
  assert.equal(h.ctl.requestDeposit("l1", 1), false);
  assert.equal(h.notices.at(-1)!.text, TH.storage.reasons.locked);
  assert.equal(h.ctl.requestWithdraw(3, 1), false, "ช่องว่าง");
  assert.equal(h.sent.length, 0);
  const full = harness();
  full.ctl.onInteraction({ requestId: "t2", targetId: STORAGE_NPC_ID, kind: "talk", storage: snap([0, 1, 2, 3].map((slot) => ({ slot, itemTypeId: SWORD, qty: 1 }))) });
  assert.equal(full.ctl.requestDeposit("j1", 1), false);
  assert.equal(full.notices.at(-1)!.text, TH.storage.reasons["storage-full"]);
  const off = harness({ connected: false });
  assert.equal(off.ctl.requestDeposit("j1", 1), false);
  assert.equal(off.notices.at(-1)!.text, TH.notConnected);
  assert.equal(off.sent.length, 0);
});

test("ถอน: กระเป๋าเต็ม = ไม่ส่ง บอก bag-full · ไม่เต็ม = ส่งช่องและจำนวน", () => {
  const full = harness({ capacity: 60 });
  full.ctl.onInteraction({ requestId: "t3", targetId: STORAGE_NPC_ID, kind: "talk", storage: snap([{ slot: 0, itemTypeId: ITEM.mpPotionM, qty: 5 }]) });
  assert.equal(full.ctl.requestWithdraw(0, 5), false, "กระเป๋าหนักเกินแล้ว");
  assert.equal(full.ctl.requestDeposit("j1", 1), true, "แต่ฝากเข้าคลังได้");
  assert.equal(full.notices.at(-1)!.text, TH.storage.reasons["bag-full"]);
  const some = harness({ capacity: 30 * itemWeight(JELLY) + itemWeight(SWORD) + 6 * itemWeight(ITEM.hpPotionS) + 1 });
  some.ctl.onInteraction({ requestId: "t4", targetId: STORAGE_NPC_ID, kind: "talk", storage: snap([{ slot: 0, itemTypeId: ITEM.hpPotionS, qty: 50 }]) });
  assert.equal(some.ctl.requestWithdraw(0, 50), true, "(G7.3) รับไม่ไหวทั้งกอง: ถอนเท่าที่รับไหว");
  assert.equal(some.sent[0]!.msg.qty, 3);
  const h = harness();
  assert.equal(h.ctl.requestWithdraw(0, 5), true);
  assert.deepEqual(h.sent, [{ type: "withdraw", msg: { requestId: "r1", npcId: STORAGE_NPC_ID, slot: 0, qty: 5 } }]);
});

test("ผลสำเร็จ: แทนที่กระเป๋าและคลังทั้งใบ แจ้งครั้งเดียว · ผลซ้ำไม่แจ้งซ้ำ · ส่งต่อได้อีกหลังได้ผล", () => {
  const h = harness();
  h.ctl.requestDeposit("j1", 5);
  const stored = { maxSlots: 4, stacks: [{ slot: 0, itemTypeId: JELLY, qty: 15 }] };
  const inv: InventorySnapshot = { stacks: [{ stackId: "j1", itemTypeId: JELLY, qty: 25 }] };
  h.ctl.onResult(result({ requestId: "r1", inventory: inv, storage: stored }));
  h.ctl.onResult(result({ requestId: "r1", inventory: inv, storage: stored }));
  assert.deepEqual(h.ctl.current, stored);
  assert.deepEqual(h.notices, [{ text: TH.storage.deposited("เยลลี่สไลม์", 5), tone: "good" }]);
  assert.deepEqual(h.ctl.log.map((l) => l.duplicate), [false, true]);
  assert.equal(h.ctl.busy, false);
  assert.equal(h.ctl.requestWithdraw(0, 5), true);
  h.ctl.onResult(result({ requestId: "r2", kind: "withdraw" }));
  assert.equal(h.notices.at(-1)!.text, TH.storage.withdrew("เยลลี่สไลม์", 5));
});

test("ผลไม่สำเร็จ: แจ้งเหตุภาษาไทย (เตือน) ทุกเหตุที่เซิร์ฟเวอร์ตอบ · ยังแทนที่กระเป๋า/คลังตามเซิร์ฟเวอร์", () => {
  for (const reason of ["too-far", "not-storage", "not-found", "locked", "bad-qty", "not-enough", "storage-full", "bag-full"] as const) {
    const h = harness();
    h.ctl.requestDeposit("j1", 1);
    h.ctl.onResult(result({ requestId: "r1", ok: false, reason, qty: 0 }));
    assert.deepEqual(h.notices, [{ text: TH.storage.reasons[reason]!, tone: "warn" }], reason);
    assert.equal(h.applied.length, 1);
  }
  const h = harness();
  h.ctl.onResult(result({ requestId: "ไม่ได้ขอ", ok: false, reason: "too-far" }));
  assert.equal(h.notices.length, 0, "ผลที่ไม่ได้ขอไม่แจ้งอะไร");
});

test("ปฏิเสธก่อนตัดสิน: ปลดค้าง · storage-unavailable/not-here แจ้งไทย · transferring เงียบ · ของคนอื่นไม่ใช่ของเรา", () => {
  const h = harness();
  h.ctl.requestDeposit("j1", 1);
  assert.equal(h.ctl.onRejected({ requestId: "r1", reason: "storage-unavailable" }), true);
  assert.deepEqual(h.notices.at(-1), { text: TH.storage.reasons["storage-unavailable"]!, tone: "warn" });
  assert.equal(h.ctl.busy, false);
  h.ctl.requestDeposit("j1", 1);
  const n = h.notices.length;
  assert.equal(h.ctl.onRejected({ requestId: "r2", reason: "transferring" }), true);
  assert.equal(h.notices.length, n);
  assert.equal(h.ctl.onRejected({ requestId: "ของคนอื่น", reason: "bad-request" }), false);
  assert.equal(h.ctl.onRejected({ reason: "bad-request" }), false);
});

test("ต่อใหม่: ส่งคำขอที่ค้างซ้ำด้วยรหัสเดิม · ได้ห้องใหม่: ลืมคำขอและคลังที่เปิดอยู่", () => {
  const h = harness();
  h.ctl.requestDeposit("j1", 5);
  h.sent.length = 0;
  h.ctl.resend();
  assert.deepEqual(h.sent, [{ type: "deposit", msg: { requestId: "r1", npcId: STORAGE_NPC_ID, stackId: "j1", qty: 5 } }]);
  assert.equal(h.ctl.requestDeposit("j1", 5, "r1"), true, "รหัสเดิมส่งซ้ำได้");
  h.ctl.onRoomChanged();
  assert.equal(h.ctl.busy, false);
  assert.equal(h.ctl.current, undefined);
});

// ---------- โหมดจำลอง ----------

test("FakeStorage: ฝาก-ถอนกติกาเดียวกับเซิร์ฟเวอร์ · ซ้อนได้รวมช่อง · ซ้อนไม่ได้ช่องละชิ้น · requestId เดิมไม่ย้ายซ้ำ · เต็ม = ไม่เปลี่ยนอะไร", () => {
  const bag = new Map([
    ["j1", { stackId: "j1", itemTypeId: JELLY, qty: 50 }],
    ["j2", { stackId: "j2", itemTypeId: JELLY, qty: 60 }],
    ["s1", { stackId: "s1", itemTypeId: SWORD, qty: 1 }],
    ["l1", { stackId: "l1", itemTypeId: ITEM.hpPotionS, qty: 2, locked: true }],
  ]);
  const fs = new FakeStorage(undefined, 2);
  const dep = (requestId: string, stackId: string, qty: number) => fs.handle("deposit", { requestId, stackId, qty }, bag);
  assert.equal(dep("a", "j1", 50).ok, true);
  assert.deepEqual(dep("a", "j1", 50), { requestId: "a", ok: true, kind: "deposit", itemTypeId: JELLY, qty: 50 }, "ซ้ำ = ผลเดิม");
  assert.equal(bag.has("j1"), false);
  assert.equal(dep("b", "j2", 60).ok, true, "50 + 49 เติมช่องเดิมให้เต็ม 99 ที่เหลือ 11 เปิดช่องใหม่");
  assert.deepEqual(fs.snapshot(), { maxSlots: 2, stacks: [{ slot: 0, itemTypeId: JELLY, qty: 99 }, { slot: 1, itemTypeId: JELLY, qty: 11 }] });
  const before = fs.snapshot();
  assert.deepEqual([dep("c", "s1", 1).reason, bag.has("s1")], ["storage-full", true]);
  assert.equal(dep("d", "l1", 1).reason, "locked");
  assert.equal(dep("e", "nope", 1).reason, "not-found");
  assert.equal(dep("f", "s1", 0).reason, "bad-qty");
  assert.equal(dep("g", "s1", 2).reason, "not-enough");
  assert.deepEqual(fs.snapshot(), before);
  // ถอน: รวมกองเดิมในกระเป๋า ไม่ได้ก็เปิดกองใหม่ · กระเป๋าเต็ม = ไม่เปลี่ยนอะไร
  const wd = (requestId: string, slot: number, qty: number) => fs.handle("withdraw", { requestId, slot, qty }, bag);
  assert.equal(wd("h", 1, 11).ok, true);
  assert.deepEqual([...bag.values()].filter((s) => s.itemTypeId === JELLY).map((s) => s.qty), [11]);
  assert.equal(wd("i", 5, 1).reason, "not-found");
  assert.equal(wd("j", 0, 100).reason, "not-enough");
  const tiny = new FakeStorage(10, 2);
  const tinyBag = new Map<string, ItemStack>([["x", { stackId: "x", itemTypeId: SWORD, qty: 1 }]]);
  tiny.handle("deposit", { requestId: "t1", stackId: "x", qty: 1 }, tinyBag);
  tinyBag.set("y", { stackId: "y", itemTypeId: ITEM.hpPotionS, qty: 1 });
  const tinyBefore = tiny.snapshot();
  assert.equal(tiny.handle("withdraw", { requestId: "t2", slot: 0, qty: 1 }, tinyBag).reason, "bag-full");
  assert.deepEqual([tiny.snapshot(), [...tinyBag.keys()]], [tinyBefore, ["y"]]);
});

test("FakeLink: คุยกับเจ้าหน้าที่คลังได้ storage · ฝากแล้วถอนกลับ จำนวนรวมไม่เปลี่ยน · ส่งซ้ำไม่ย้ายซ้ำ · คนอื่น = unknown-target", async (t) => {
  const link = new FakeLink({ name: "ทดสอบคลัง", lagMs: 0 });
  t.after(() => clearInterval((link as unknown as { timer: ReturnType<typeof setInterval> }).timer));
  const talks: InteractionEvent[] = [];
  const results: StorageResult[] = [];
  const rejected: string[] = [];
  const inventories: InventorySnapshot[] = [];
  link.on("interaction", (e) => talks.push(e));
  link.on("storageResult", (r) => results.push(r));
  link.on("rejected", (r) => rejected.push(r.reason));
  link.on("inventory", (e) => inventories.push(e));
  const until = async (check: () => boolean, label: string) => {
    const started = Date.now();
    while (!check()) {
      if (Date.now() - started > 3000) throw new Error(`รอไม่ครบเวลา: ${label}`);
      await new Promise((r) => setTimeout(r, 5));
    }
  };
  link.start();
  await until(() => link.status === "connected" && inventories.length >= 1, "เชื่อมต่อแล้ว");
  const potion = inventories[0]!.stacks.find((s) => s.itemTypeId === ITEM.hpPotionS)!;
  link.sendInteract({ requestId: "t1", targetId: STORAGE_NPC_ID });
  link.sendInteract({ requestId: "t2", targetId: "guild-clerk" });
  await until(() => talks.length === 1 && rejected.length === 1, "ผลคุย");
  assert.deepEqual([talks[0]!.kind, talks[0]!.storage], ["talk", { maxSlots: STORAGE_SLOTS, stacks: [] }]);
  assert.equal(rejected[0], "unknown-target");

  link.sendStorageDeposit!({ requestId: "d1", npcId: STORAGE_NPC_ID, stackId: potion.stackId, qty: 2 });
  link.sendStorageDeposit!({ requestId: "d1", npcId: STORAGE_NPC_ID, stackId: potion.stackId, qty: 2 });
  await until(() => results.length === 2, "ผลฝาก 2 ครั้ง");
  assert.deepEqual(results.map((r) => [r.ok, r.qty]), [[true, 2], [true, 2]]);
  assert.deepEqual(results[1]!.storage.stacks, [{ slot: 0, itemTypeId: ITEM.hpPotionS, qty: 2 }], "ฝากครั้งเดียว");
  assert.equal(results[1]!.inventory.stacks.find((s) => s.itemTypeId === ITEM.hpPotionS)!.qty, potion.qty - 2);

  link.sendStorageWithdraw!({ requestId: "w1", npcId: STORAGE_NPC_ID, slot: 0, qty: 2 });
  await until(() => results.length === 3, "ผลถอน");
  assert.deepEqual([results[2]!.ok, results[2]!.storage.stacks], [true, []]);
  assert.equal(results[2]!.inventory.stacks.filter((s) => s.itemTypeId === ITEM.hpPotionS).reduce((n, s) => n + s.qty, 0), potion.qty, "จำนวนรวมเท่าเดิม");
});
