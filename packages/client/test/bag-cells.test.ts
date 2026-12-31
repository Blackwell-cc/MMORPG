// (G7.159–G7.161 31 ธ.ค. 2026) ช่องในกระเป๋าฝั่งหน้าเกม: ขยับทันที รอเซิร์ฟเวอร์ ส่งไม่ออก และคำขอทิ้งของ
import assert from "node:assert/strict";
import { test } from "node:test";
import type { InventorySnapshot, ItemStack } from "@upclass/shared";
import type { DiscardMessage } from "@upclass/shared/bag-layout.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { ARRANGE_WAIT_MS, BagCellState, clampQty } from "../src/logic/bag-cells.ts";
import { BagControl, type BagControlHost } from "../src/scenes/bag-control.ts";

const stack = (stackId: string, itemTypeId: string = ITEM.slimeJelly, qty = 5): ItemStack => ({ stackId, itemTypeId, qty });
const A = stack("a"), B = stack("b"), C = stack("c");
const snap = (stacks: ItemStack[], cells: number[]): InventorySnapshot => ({ stacks, cells });
const show = (s: BagCellState, stacks: ItemStack[]) => Object.fromEntries(s.cells(stacks));

test("a move shows at once, survives a bag that arrives before the answer, then follows the server", () => {
  const s = new BagCellState();
  s.fromInventory(snap([A, B], [0, 1]));
  assert.deepEqual(s.run({ stackId: "a", to: 1 }, [A, B], 0), { seq: 1, stackId: "a", to: 1 });
  assert.deepEqual(show(s, [A, B]), { a: 1, b: 0 });
  s.fromInventory(snap([A, B], [0, 1]));
  assert.deepEqual(show(s, [A, B]), { a: 1, b: 0 });
  s.run({ stackId: "b", to: 5 }, [A, B], 0);
  s.fromServer({ seq: 1, cells: { a: 1, b: 0 } });
  assert.deepEqual(show(s, [A, B]), { a: 1, b: 5 }, "คำสั่งที่สองยังรออยู่");
  s.fromServer({ seq: 2, cells: { a: 1, b: 5 } });
  assert.deepEqual(show(s, [A, B, C]), { a: 1, b: 5, c: 0 }, "ของใหม่ลงช่องว่างแรก");
});

test("no answer or a failed send goes back to the server's positions; partial bags keep them; an old server arranges locally", () => {
  const s = new BagCellState();
  s.fromInventory(snap([A, B], [0, 1]));
  s.run({ stackId: "a", to: 4 }, [A, B], 0);
  assert.equal(s.expire(ARRANGE_WAIT_MS), false);
  assert.equal(s.expire(ARRANGE_WAIT_MS + 1), true);
  assert.deepEqual(show(s, [A, B]), { a: 0, b: 1 });
  s.undo(s.run({ auto: true }, [A, B], 0)!.seq);
  s.fromInventory({ stacks: [B, A] });
  assert.deepEqual(show(s, [B, A]), { a: 0, b: 1 });
  const old = new BagCellState();
  assert.equal(old.run({ stackId: "a", to: 3 }, [A, B], 0), undefined);
  assert.equal(old.cells([A, B]).get("a"), 3);
});

function control() {
  const sent: DiscardMessage[] = [], notices: string[] = [];
  let n = 0;
  const link = { status: "connected", sendDiscard: (m: DiscardMessage) => { sent.push(m); return true; }, sendBagArrange: () => link.status === "connected" };
  const bag = [A, B];
  const c = new BagControl({
    link, hud: { notice: (text: string) => notices.push(text) }, newRequestId: () => `id-${++n}`, bag: () => bag, applyInventory: () => {}, refresh: () => {},
  } as unknown as BagControlHost);
  return { c, link, sent, notices };
}

test("discard: off until the server sends positions, one request at a time, resent with the same id, late retry keeps the id", () => {
  const { c, link, sent, notices } = control();
  assert.equal(c.discard("a", 1, false), false);
  c.cells.fromInventory(snap([A, B], [0, 1]));
  assert.equal(c.discard("a", 1, false), true);
  assert.equal(c.discard("b", 1, false), false, "รอผลอยู่");
  c.resend();
  assert.deepEqual(sent.map((m) => m.requestId), ["id-1", "id-1"]);
  c.tick(performance.now() + 5_000);
  assert.equal(c.discard("a", 1, false), true);
  assert.equal(sent.at(-1)!.requestId, "id-1", "หมดเวลารอแล้วกดใหม่ = รหัสเดิม ไม่ทิ้งสองครั้ง");
  const told = notices.length;
  c.onDiscard({ requestId: "id-1", ok: true, itemTypeId: ITEM.slimeJelly, qty: 1 });
  c.onDiscard({ requestId: "id-1", ok: true, itemTypeId: ITEM.slimeJelly, qty: 1 });
  assert.equal(notices.length, told + 1, "คำตอบซ้ำไม่แจ้งซ้ำ");
  link.status = "reconnecting";
  assert.equal(c.discard("b", 1, false), false);
  assert.equal(c.move("a", 9), false);
  assert.equal(c.cellOf().get("a"), 0, "ส่งไม่ออก ของกลับที่เดิม");
});

test("quantity box: kept between 1 and what is owned", () => {
  assert.deepEqual(["", "abc", "0", "-3", "2.9", "7", "500"].map((v) => clampQty(v, 10)), [1, 1, 1, 1, 2, 7, 10]);
});
