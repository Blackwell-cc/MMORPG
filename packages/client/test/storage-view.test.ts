// หน้าต่างคลังแบบ A (G8.19 · แชมป์ 16 ธ.ค. 2026): ค้นหา/หมวดแต่ละฝั่ง อ้างเลขช่องและรหัสกองจริง · ตัวอย่างก่อนยืนยันทั้งหมด
// ทั้งหมดแบบกรอง: ส่งทีละกองเฉพาะชนิดที่แสดงอยู่ ข้ามกองล็อก · คลังเต็มกลางทาง = บอกผลบางส่วน · ต่อใหม่ไม่ย้ายซ้ำ
import { test } from "node:test";
import assert from "node:assert/strict";
import type { ItemStack, StorageSnapshot } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { STORAGE_NPC_ID } from "@upclass/shared/data/storage.ts";
import { FakeStorage } from "../src/fake/fake-storage.ts";
import { bulkCount, planBulkStep } from "../src/logic/storage-bulk.ts";
import {
  bagGridLines,
  bulkKeep,
  bulkPreview,
  gridCellCount,
  isFiltering,
  matchesFilter,
  NO_FILTER,
  storageGridCells,
  type StorageFilter,
} from "../src/logic/storage-view.ts";
import { itemName, TH } from "../src/logic/text-th.ts";
import type { StorageResult } from "../src/net/shop-protocol.ts";
import { StorageControl } from "../src/scenes/storage-control.ts";

const JELLY = ITEM.slimeJelly;
const SWORD = ITEM.travelerSword;
const SHIELD = ITEM.travelerShield;
const POTION = ITEM.hpPotionS;
const f = (query: string, category: StorageFilter["category"] = "all"): StorageFilter => ({ query, category });
const line = (stackId: string, itemTypeId: string, qty = 1, locked = false) => ({ stackId, itemTypeId, qty, name: itemName(itemTypeId), ...(locked ? { locked: true } : {}) });

test("คำค้นและหมวด: ไม่สนตัวพิมพ์ ค้นคำในชื่อ หมวดตามกระเป๋า V88 · ไม่กรอง = ทุกอย่าง", () => {
  assert.equal(isFiltering(NO_FILTER), false);
  assert.equal(isFiltering(f("  ")), false, "ช่องว่างล้วนไม่นับเป็นคำค้น");
  assert.equal(isFiltering(f("", "weapon")), true);
  const jelly = itemName(JELLY);
  assert.equal(matchesFilter(JELLY, jelly, f(jelly.slice(1, 4))), true);
  assert.equal(matchesFilter(JELLY, jelly, f("ไม่มีคำนี้")), false);
  assert.equal(matchesFilter(SWORD, itemName(SWORD), f("", "weapon")), true);
  assert.equal(matchesFilter(SHIELD, itemName(SHIELD), f("", "weapon")), false, "โล่อยู่หมวดอุปกรณ์");
  assert.equal(matchesFilter(POTION, itemName(POTION), f("", "use")), true);
  assert.equal(matchesFilter("Weapon.X", "Sword ABC", f("sword abc")), true, "ไม่สนตัวพิมพ์เล็กใหญ่");
});

test("ช่องคลัง: ไม่กรอง = ตามเลขช่องจริง ช่องว่างคงที่ · กรอง = เฉพาะช่องที่ตรง เรียงเลขช่อง · อย่างน้อย 5 แถว 8 คอลัมน์", () => {
  const s: StorageSnapshot = { maxSlots: 40, stacks: [{ slot: 7, itemTypeId: SWORD, qty: 1 }, { slot: 2, itemTypeId: JELLY, qty: 64 }, { slot: 30, itemTypeId: POTION, qty: 18 }] };
  const all = storageGridCells(s, NO_FILTER, itemName);
  assert.equal(all.length, 40);
  assert.equal(all[2]!.stack?.itemTypeId, JELLY);
  assert.equal(all[7]!.stack?.slot, 7);
  assert.equal(all[3]!.stack, undefined);
  const weapons = storageGridCells(s, f("", "weapon"), itemName);
  assert.equal(weapons.length, 40, "เติมช่องว่างให้ครบ 5 แถว");
  assert.deepEqual(weapons.filter((c) => c.stack).map((c) => c.stack!.slot), [7], "ช่องที่แสดงอ้างเลขช่องจริง 7 ไม่ใช่ลำดับ 0");
  const two = storageGridCells(s, f("", "drop"), itemName).filter((c) => c.stack);
  assert.deepEqual(two.map((c) => c.stack!.slot), [2]);
  // คลังใหญ่กว่า 40 ช่อง (ค่าจากเซิร์ฟเวอร์ G8.15) วาดครบทุกช่อง
  assert.equal(storageGridCells({ maxSlots: 60, stacks: [] }, NO_FILTER, itemName).length, 64, "60 ช่องปัดขึ้นเต็มแถว 8");
  assert.equal(gridCellCount(0), 40);
  assert.equal(gridCellCount(41), 48);
});

test("ช่องกระเป๋า: ไม่แสดงเงิน · กรองแล้วคืนกองจริง (รหัสกองเดิม) ตามลำดับกระเป๋า", () => {
  const bag = [line("w", ITEM.coin, 900), line("a", JELLY, 12), line("b", SWORD), line("c", POTION, 24), line("d", SWORD, 1, true)];
  assert.deepEqual(bagGridLines(bag, NO_FILTER).map((l) => l.stackId), ["a", "b", "c", "d"]);
  assert.deepEqual(bagGridLines(bag, f("", "weapon")).map((l) => l.stackId), ["b", "d"]);
  assert.deepEqual(bagGridLines(bag, f(itemName(POTION))).map((l) => l.stackId), ["c"]);
});

test("ตัวอย่างก่อนยืนยันทั้งหมด: ฝาก = กองที่แสดงลบกองล็อก · ถอน = ช่องที่แสดง · นับกองที่ซ่อนโดยตัวกรอง", () => {
  const bag = [line("w", ITEM.coin, 900), line("a", JELLY, 12), line("b", SWORD), line("c", POTION, 24), line("d", SWORD, 1, true)];
  const store: StorageSnapshot = { maxSlots: 40, stacks: [{ slot: 0, itemTypeId: JELLY, qty: 64 }, { slot: 1, itemTypeId: SHIELD, qty: 1 }, { slot: 5, itemTypeId: SWORD, qty: 1 }] };
  assert.deepEqual(bulkPreview("deposit", bag, store, NO_FILTER, itemName), { kind: "deposit", move: 3, locked: 1, hidden: 0 });
  assert.deepEqual(bulkPreview("deposit", bag, store, f("", "weapon"), itemName), { kind: "deposit", move: 1, locked: 1, hidden: 2 });
  assert.deepEqual(bulkPreview("withdraw", bag, store, NO_FILTER, itemName), { kind: "withdraw", move: 3, locked: 0, hidden: 0 });
  assert.deepEqual(bulkPreview("withdraw", bag, store, f("", "gear"), itemName), { kind: "withdraw", move: 1, locked: 0, hidden: 2 });
  // ข้อความยืนยันบอกจำนวนกองที่จะย้ายและที่ข้าม
  assert.match(TH.storage.confirm.body("deposit", 3, false), /3 กอง/);
  assert.match(TH.storage.confirm.locked(1), /ข้าม 1 กอง/);
});

test("ตัวกรองของคิวทั้งหมด: ไม่กรอง = ไม่ส่งตัวกรอง · กรอง = ฝาก/ถอนเฉพาะชนิดที่ตรง · ค่าที่จำไว้ไม่เปลี่ยนตามช่องค้นหาภายหลัง", () => {
  assert.equal(bulkKeep(NO_FILTER, itemName), undefined);
  const live = f("", "weapon");
  const keep = bulkKeep(live, itemName)!;
  live.category = "use";
  assert.equal(keep(SWORD), true, "จำหมวดตอนกดยืนยัน");
  assert.equal(keep(POTION), false);
  const bag = [{ stackId: "a", itemTypeId: JELLY, qty: 5 }, { stackId: "b", itemTypeId: SWORD, qty: 1 }];
  const store: StorageSnapshot = { maxSlots: 4, stacks: [{ slot: 0, itemTypeId: JELLY, qty: 3 }, { slot: 2, itemTypeId: SWORD, qty: 1 }] };
  assert.equal(bulkCount("deposit", bag, store, keep), 1);
  assert.equal(bulkCount("withdraw", bag, store, keep), 1);
  assert.deepEqual(planBulkStep("deposit", bag, store, 200, keep), { move: { kind: "deposit", stackId: "b", itemTypeId: SWORD, qty: 1 } });
  assert.deepEqual(planBulkStep("withdraw", bag, store, 200, keep), { move: { kind: "withdraw", slot: 2, itemTypeId: SWORD, qty: 1 } });
});

// ---------- คิวกับเซิร์ฟเวอร์จำลอง ----------

const st = (stackId: string, itemTypeId: string, qty = 1, locked = false): ItemStack => ({ stackId, itemTypeId, qty, ...(locked ? { locked: true } : {}) });

function rig(bag: ItemStack[], slots = 4) {
  const serverBag = new Map(bag.map((s) => [s.stackId, { ...s }]));
  const clientBag = new Map(bag.map((s) => [s.stackId, { ...s }]));
  const server = new FakeStorage(5250, slots);
  const outbox: Array<ReturnType<FakeStorage["handle"]>> = [];
  const sent: Array<{ kind: string; msg: Record<string, unknown> }> = [];
  const notices: string[] = [];
  let n = 0;
  const reply = (kind: "deposit" | "withdraw", msg: Record<string, unknown>) => {
    sent.push({ kind, msg });
    outbox.push(server.handle(kind, msg, serverBag));
    return true;
  };
  const ctl = new StorageControl({
    link: { status: "connected", sendStorageDeposit: (m: Record<string, unknown>) => reply("deposit", m), sendStorageWithdraw: (m: Record<string, unknown>) => reply("withdraw", m) } as never,
    hud: { notice: (text: string) => notices.push(text) } as never,
    newRequestId: () => `r${++n}`,
    applyInventory: (s) => {
      clientBag.clear();
      for (const x of s.stacks) clientBag.set(x.stackId, { ...x });
    },
    bagLines: () => [...clientBag.values()],
    bagCapacity: 5250,
  });
  ctl.onInteraction({ requestId: "t", targetId: STORAGE_NPC_ID, kind: "talk", storage: server.snapshot() });
  const drain = (oneAtATime = true) => {
    for (let guard = 0; outbox.length > 0 && guard < 50; guard++) {
      if (oneAtATime) assert.ok(outbox.length <= 1, "ไม่ส่งคำขอซ้อนกัน");
      const a = outbox.shift()!;
      ctl.onResult({ ...a, inventory: { stacks: [...serverBag.values()].map((s) => ({ ...s })) }, storage: server.snapshot() } as StorageResult);
    }
  };
  const total = (id: string) =>
    [...serverBag.values()].filter((s) => s.itemTypeId === id).reduce((a, s) => a + s.qty, 0) +
    server.snapshot().stacks.filter((s) => s.itemTypeId === id).reduce((a, s) => a + s.qty, 0);
  return { ctl, server, serverBag, clientBag, sent, notices, drain, total };
}

test("ฝากทั้งหมดแบบกรองหมวดอาวุธ: ย้ายเฉพาะดาบที่ไม่ล็อก · ยาและเยลลี่อยู่ในกระเป๋า · ยอดรวมแต่ละชนิดคงเดิม", () => {
  const r = rig([st("w", ITEM.coin, 50), st("a", JELLY, 5), st("b", SWORD), st("c", POTION, 3), st("d", SWORD, 1, true), st("e", SWORD)], 10);
  const before = [JELLY, SWORD, POTION].map(r.total);
  assert.equal(r.ctl.startBulk("deposit", bulkKeep(f("", "weapon"), itemName)), true);
  r.drain();
  assert.deepEqual(r.sent.map((s) => s.msg.stackId), ["b", "e"], "ส่งเฉพาะดาบที่ไม่ล็อก ทีละกอง");
  assert.deepEqual([...r.clientBag.keys()].sort(), ["a", "c", "d", "w"]);
  assert.deepEqual(r.server.snapshot().stacks.map((s) => s.itemTypeId), [SWORD, SWORD]);
  assert.deepEqual([JELLY, SWORD, POTION].map(r.total), before, "ไม่มีของเพิ่มหรือหาย");
  assert.deepEqual(r.notices, [TH.storage.bulk.depositDone(2)]);
});

test("ถอนทั้งหมดแบบค้นชื่อ: ถอนเฉพาะช่องที่ตรง · คลังเต็มกลางทางตอนฝาก = บอกผลบางส่วน X จาก N", () => {
  const r = rig([st("a", JELLY, 5), st("b", SWORD), st("c", SHIELD), st("d", SWORD)], 2);
  assert.equal(r.ctl.startBulk("deposit"), true);
  r.drain();
  assert.equal(r.server.snapshot().stacks.length, 2, "คลัง 2 ช่องเต็ม");
  assert.deepEqual(r.notices.at(-1), TH.storage.bulk.partial("deposit", 2, 4, TH.storage.reasons["storage-full"]!));
  const swordName = itemName(SWORD);
  assert.equal(r.ctl.startBulk("withdraw", bulkKeep(f(swordName), itemName)), true);
  r.drain();
  assert.deepEqual(r.sent.filter((s) => s.kind === "withdraw").length, 1, "ถอนเฉพาะช่องดาบ");
  assert.deepEqual(r.server.snapshot().stacks.map((s) => s.itemTypeId), [JELLY]);
  assert.equal(r.total(SWORD), 2);
});

test("ส่งคำขอซ้ำหลังต่อใหม่ (resend รหัสเดิม): เซิร์ฟเวอร์ตอบผลเดิม ไม่ย้ายซ้ำ ยอดคงเดิม", () => {
  const r = rig([st("a", JELLY, 10)], 4);
  assert.equal(r.ctl.requestDeposit("a", 4), true);
  r.ctl.resend();
  r.ctl.resend();
  assert.equal(r.sent.length, 3, "ส่งรหัสเดิม 3 ครั้ง");
  assert.equal(new Set(r.sent.map((s) => s.msg.requestId)).size, 1);
  r.drain(false);
  assert.equal(r.total(JELLY), 10);
  assert.deepEqual(r.server.snapshot().stacks, [{ slot: 0, itemTypeId: JELLY, qty: 4 }]);
  assert.equal(r.clientBag.get("a")?.qty, 6);
  assert.deepEqual(r.notices, [TH.storage.deposited(itemName(JELLY), 4)], "แจ้งครั้งเดียว");
});
