// (G7.159–G7.161 31 ธ.ค. 2026) ช่องในกระเป๋าที่เซิร์ฟเวอร์จำ และการทิ้งของ · SQLite จริงในไฟล์ชั่วคราว
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { test, type TestContext } from "node:test";
import { ITEM } from "@upclass/shared/data/items.ts";
import { BAG_LAST_CELL, arrangeCells, bagKindOf, discardDefaultQty, discardNeedsSure, moveStack, reconcileCells } from "@upclass/shared/bag-layout.ts";
import { inventorySnapshot } from "../../src/items/inventory-snapshot.ts";
import { DISCARD_KEEP_MS } from "../../src/bag/bag-ledger.ts";
import type { DurableServices } from "../../src/persistence/index.ts";
import { tempSaves } from "../persistence/temp-save.ts";

const RARE = JSON.stringify({ grade: "rare", options: [] });

/** ตัวละครที่มีของตามที่กำหนดเท่านั้น */
async function hero(t: TestContext) {
  let db: DatabaseSync;
  t.after(() => db.close()); // ก่อนที่ tempSaves ลบโฟลเดอร์
  const saves = tempSaves(t);
  let s: DurableServices = saves.open();
  const { playerId } = await s.save.loadOrCreatePlayer("account.bag.1", "Bag");
  db = new DatabaseSync(saves.file);
  db.prepare("DELETE FROM item_stacks WHERE player_id=?").run(playerId);
  const put = (stackId: string, itemTypeId: string, qty = 1, extra: { locked?: number; quality?: string; forge?: number } = {}) => {
    db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at, locked, quality_json) VALUES (?,?,?,?,?,?,?)")
      .run(stackId, playerId, itemTypeId, qty, 1, extra.locked ?? 0, extra.quality ?? null);
    if (extra.forge) db.prepare("INSERT INTO forge_levels (stack_id, level) VALUES (?,?)").run(stackId, extra.forge);
  };
  return {
    playerId, db, put, saves,
    get bag() { return s.save.bag; },
    get services() { return s; },
    cells: () => Object.fromEntries(s.save.bag.cells(playerId)),
    move: (stackId: string, to: number) => Object.fromEntries(s.save.bag.arrange(playerId, { seq: 1, stackId, to })),
    auto: () => Object.fromEntries(s.save.bag.arrange(playerId, { seq: 1, auto: true })),
    discard: (requestId: string, stackId: string, qty: number, sure = false) => s.save.bag.discard({ playerId, requestId, stackId, qty, sure }),
    qty: (stackId: string) => Number(db.prepare("SELECT qty FROM item_stacks WHERE stack_id=?").get(stackId)?.qty ?? 0),
    async restart() { await s.save.close(); s = saves.open(); },
  };
}

test("rules: swap, empty cell, repeated move, bad cells, new stacks fill the first gap, broken positions are repaired", () => {
  const cells = new Map([["a", 0], ["b", 1], ["c", 2]]);
  assert.equal(moveStack(cells, "a", 2), true);
  assert.deepEqual([...cells], [["a", 2], ["b", 1], ["c", 0]]);
  assert.equal(moveStack(cells, "a", 2), false, "ส่งซ้ำไม่สลับกลับ");
  assert.equal(moveStack(cells, "b", 9), true);
  for (const to of [-1, 1.5, Number.NaN, BAG_LAST_CELL + 1]) assert.equal(moveStack(cells, "a", to), false);
  assert.equal(moveStack(cells, "gone", 3), false);
  assert.deepEqual([...reconcileCells(cells, ["a", "b", "new1", "new2"])], [["a", 2], ["b", 9], ["new1", 0], ["new2", 1]]);
  assert.deepEqual([...reconcileCells(new Map([["a", 4], ["b", 4], ["c", "x" as never]]), ["a", "b", "c"])], [["a", 4], ["b", 0], ["c", 1]]);
});

test("rules: automatic order is gear, consumables, materials, others, then rarity, level and name; the same whatever the input order", () => {
  const stacks = [
    { stackId: "jelly2", itemTypeId: ITEM.slimeJelly, qty: 3 },
    { stackId: "letter", itemTypeId: "quest.letter", qty: 1 },
    { stackId: "potion", itemTypeId: ITEM.hpPotionS, qty: 9 },
    { stackId: "amber", itemTypeId: ITEM.goldAcorn, qty: 1 },
    { stackId: "jelly1", itemTypeId: ITEM.slimeJelly, qty: 99 },
    { stackId: "sword1", itemTypeId: ITEM.starterSword, qty: 1 },
    { stackId: "wolf", itemTypeId: ITEM.azureWolfSword, qty: 1 },
    { stackId: "rare", itemTypeId: ITEM.starterSword, qty: 1, quality: JSON.parse(RARE) },
    { stackId: "plus", itemTypeId: ITEM.starterSword, qty: 1, forgeLevel: 3 },
  ];
  const order = (list: typeof stacks) => [...arrangeCells(list)].sort((a, b) => a[1] - b[1]).map(([id]) => id);
  const first = order(stacks);
  assert.deepEqual(first, ["rare", "wolf", "plus", "sword1", "potion", "amber", "jelly1", "jelly2", "letter"]);
  assert.deepEqual(order([...stacks].reverse()), first);
  assert.deepEqual([...arrangeCells(stacks).values()], stacks.map((_, i) => i), "ไม่มีช่องว่าง");
  assert.equal(discardDefaultQty(stacks[4]!), 99);
  assert.equal(discardDefaultQty(stacks[2]!), 1);
  assert.deepEqual(stacks.filter(discardNeedsSure).map((s) => s.stackId), ["rare", "plus"]);
  assert.equal(bagKindOf("quest.letter"), "quest");
  // (G7.214) the scythe sits with the weapons, the lantern with the other off-hand gear like the spellbook
  assert.deepEqual(["sb-gear-bud-scythe", "sb-gear-bud-lantern", "hw-maple-staff"].map(bagKindOf), ["weapon", "gear", "weapon"]);
});

test("positions: move, swap, gaps, new and sold stacks; the same after a restart and on another machine", async (t) => {
  const h = await hero(t);
  h.put("a", ITEM.slimeJelly, 5);
  h.put("b", ITEM.hpPotionS, 5);
  assert.deepEqual(h.cells(), { b: 0, a: 1 }, "ครั้งแรกเริ่มจากแบบจัดอัตโนมัติ");
  assert.deepEqual(h.move("a", 7), { b: 0, a: 7 });
  h.put("c", ITEM.slimeJelly, 1);
  assert.deepEqual(h.cells(), { a: 7, b: 0, c: 1 });
  assert.deepEqual(h.move("c", 0), { a: 7, b: 1, c: 0 });
  assert.deepEqual(h.move("stolen", 3), { a: 7, b: 1, c: 0 }, "กองที่ไม่มีถูกมองข้าม");
  h.db.prepare("DELETE FROM item_stacks WHERE stack_id='c'").run();
  assert.deepEqual(h.cells(), { a: 7, b: 1 });
  await h.restart();
  assert.deepEqual(h.cells(), { a: 7, b: 1 });
  const sent = await inventorySnapshot(h.services, h.playerId);
  assert.deepEqual(sent.stacks.map((s, i) => [s.itemTypeId === ITEM.coin ? "coin" : s.stackId, sent.cells![i]]).filter(([id]) => id !== "coin"), [["a", 7], ["b", 1]]);
  assert.ok(sent.stacks.every((s, i) => s.itemTypeId !== ITEM.coin || sent.cells![i] === -1));
  assert.deepEqual(h.auto(), { b: 0, a: 1 });
  assert.deepEqual(h.auto(), { b: 0, a: 1 }, "กดซ้ำได้ผลเดิม");
  h.db.prepare("UPDATE bag_layouts SET cells='broken'").run();
  assert.deepEqual(h.cells(), { b: 0, a: 1 }, "แถวเสียไม่ทำให้กระเป๋าเปิดไม่ได้");
  assert.equal(h.qty("a"), 5);
  assert.equal(h.qty("b"), 5);
});

test("positions follow a worn piece out of the bag and back into the first empty cell", async (t) => {
  const h = await hero(t);
  h.put("cap", ITEM.leatherCap);
  h.put("jelly", ITEM.slimeJelly, 2);
  assert.deepEqual(h.move("cap", 6), { cap: 6, jelly: 1 });
  const row = h.db.prepare("SELECT * FROM item_stacks WHERE stack_id='cap'").get()!;
  h.db.prepare("DELETE FROM item_stacks WHERE stack_id='cap'").run();
  h.db.prepare("INSERT INTO equipped_items (player_id, slot, stack_id, item_type_id, locked, created_at, equipped_at) VALUES (?, 'head', 'cap', ?, 0, 1, 1)").run(h.playerId, String(row.item_type_id));
  assert.deepEqual(h.cells(), { jelly: 1 });
  assert.equal(h.discard("r", "cap", 1), "worn");
  h.db.prepare("DELETE FROM equipped_items WHERE stack_id='cap'").run();
  h.put("cap", ITEM.leatherCap);
  assert.deepEqual(h.cells(), { jelly: 1, cap: 0 });
});

test("throw away: part, all, sent twice, after a restart, and every refusal leaves the bag alone", async (t) => {
  const h = await hero(t);
  h.put("jelly", ITEM.slimeJelly, 10);
  h.put("lock", ITEM.slimeJelly, 4, { locked: 1 });
  h.put("letter", "quest.letter", 1);
  const before = JSON.stringify(h.db.prepare("SELECT * FROM item_stacks ORDER BY stack_id").all());
  assert.equal(h.discard("x1", "jelly", 11), "not-enough");
  for (const qty of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) assert.equal(h.discard("x2", "jelly", qty), "bad-qty");
  assert.equal(h.discard("x3", "lock", 1), "locked");
  assert.equal(h.discard("x4", "letter", 1), "quest-item");
  assert.equal(h.discard("x5", "nothing", 1), "not-found");
  assert.equal(h.discard("x6", "wallet", 1), "not-found");
  assert.equal(JSON.stringify(h.db.prepare("SELECT * FROM item_stacks ORDER BY stack_id").all()), before);

  assert.deepEqual(h.discard("r1", "jelly", 4), { itemTypeId: ITEM.slimeJelly, qty: 4, repeated: false });
  assert.deepEqual(h.discard("r1", "jelly", 4), { itemTypeId: ITEM.slimeJelly, qty: 4, repeated: true });
  assert.equal(h.qty("jelly"), 6);
  await h.restart();
  assert.equal(typeof h.discard("r1", "jelly", 4), "object");
  assert.equal(h.qty("jelly"), 6);
  h.discard("r2", "jelly", 6);
  assert.equal(h.qty("jelly"), 0);
  assert.deepEqual(h.discard("r2", "jelly", 6), { itemTypeId: ITEM.slimeJelly, qty: 6, repeated: true }, "กองหมดแล้วส่งซ้ำยังได้ผลเดิม");
  assert.equal("jelly" in h.cells(), false);
});

test("throw away: another player's stack is not found; valuable gear needs the second confirm and leaves no upgrade behind", async (t) => {
  const h = await hero(t);
  const other = await h.services.save.loadOrCreatePlayer("account.bag.2", "Other");
  h.put("rare", ITEM.leatherCap, 1, { quality: RARE });
  h.put("plus", ITEM.leatherCap, 1, { forge: 2 });
  h.put("plain", ITEM.leatherCap, 1);
  assert.equal(h.bag.discard({ playerId: other.playerId, requestId: "o", stackId: "plain", qty: 1, sure: true }), "not-found");
  assert.equal(h.discard("1", "rare", 1), "need-sure");
  assert.equal(h.discard("2", "plus", 1), "need-sure");
  assert.equal(typeof h.discard("3", "plain", 1), "object");
  assert.equal(typeof h.discard("4", "rare", 1, true), "object");
  assert.equal(typeof h.discard("5", "plus", 1, true), "object");
  assert.equal(h.db.prepare("SELECT COUNT(*) AS n FROM forge_levels WHERE stack_id='plus'").get()!.n, 0);
  h.db.prepare("UPDATE discard_requests SET created_at=created_at-? WHERE request_id='3'").run(DISCARD_KEEP_MS + 1000);
  h.put("jelly", ITEM.slimeJelly, 1);
  h.discard("6", "jelly", 1);
  assert.deepEqual(h.db.prepare("SELECT request_id FROM discard_requests ORDER BY request_id").all().map((r) => r.request_id), ["4", "5", "6"]);
});
