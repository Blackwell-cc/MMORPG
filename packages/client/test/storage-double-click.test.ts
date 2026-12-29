// (G7.131 · แชมป์ 28 ธ.ค. 2026) หน้าต่างคลังตัวจริงบนหน้าเว็บจำลอง: ดับเบิลคลิกหรือแตะสองครั้งย้ายของชิ้นเดียว
import { doc, type FakeEl } from "./fake-page.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { ITEM } from "@upclass/shared/data/items.ts";
import type { StorageView } from "../src/scenes/storage-control.ts";
import type { BagLine } from "../src/view/renderer.ts";
const { StorageWindow } = await import("../src/ui/storage-window.ts");

const line = (stackId: string, itemTypeId: string, qty = 1) => ({ stackId, itemTypeId, qty, name: itemTypeId }) as BagLine;
const stack = (slot: number, itemTypeId: string, qty = 1) => ({ slot, itemTypeId, qty });

function open(bag: BagLine[], stacks: ReturnType<typeof stack>[] = []) {
  doc.body.replaceChildren();
  let now = 10_000;
  const real = performance.now;
  performance.now = () => now;
  const moved: string[] = [];
  const view = () => ({ npcId: "n", storage: { maxSlots: 20, stacks }, busy: false }) as unknown as StorageView;
  // เซิร์ฟเวอร์ตอบทันที: ของออก แล้วชิ้นถัดไปเลื่อนมาอยู่ช่องเดิม
  const win = new StorageWindow(doc.body as unknown as HTMLElement, {
    onDeposit: (id, qty) => {
      moved.push(`${id}x${qty}`);
      bag = bag.map((l) => (l.stackId === id ? { ...l, qty: l.qty - qty } : l)).filter((l) => l.qty > 0);
      win.setBag(bag);
    },
    onWithdraw: (slot, qty) => {
      moved.push(`s${slot}x${qty}`);
      stacks = stacks.filter((s) => s.slot !== slot);
      win.update(view());
    },
    onClose() {}, onDepositAll() {}, onWithdrawAll() {},
  });
  win.setBag(bag);
  win.open(view());
  const cell = (side: string, i: number) => doc.querySelectorAll(`.sta-${side} .sta-slot`)[i] as FakeEl;
  return { moved, cell, wait: (ms: number) => (now += ms), done: () => { win.destroy(); performance.now = real; } };
}

test("G7.131 a double click in the bag deposits one item; the next item under the pointer stays", () => {
  const w = open([line("a", ITEM.travelerSword), line("b", ITEM.travelerShield), line("c", ITEM.slimeJelly, 5)]);
  try {
    w.cell("bag", 0).click();
    w.wait(150);
    w.cell("bag", 0).click();
    assert.deepEqual(w.moved, ["ax1"]);
    // ตั้งใจย้ายช่องอื่นต่อทันทีได้ และช่องเดิมกดใหม่ได้เมื่อพ้นระยะดับเบิลคลิก
    w.cell("bag", 1).click();
    assert.deepEqual(w.moved, ["ax1", "cx5"]);
    w.wait(600);
    w.cell("bag", 0).click();
    assert.deepEqual(w.moved, ["ax1", "cx5", "bx1"]);
  } finally {
    w.done();
  }
});

test("G7.131 quick Shift clicks on one stack still move one piece each", () => {
  const w = open([line("c", ITEM.slimeJelly, 5), line("a", ITEM.travelerSword)]);
  try {
    for (let i = 0; i < 3; i++) {
      w.cell("bag", 0).fire("click", { shiftKey: true });
      w.wait(120);
    }
    assert.deepEqual(w.moved, ["cx1", "cx1", "cx1"]);
  } finally {
    w.done();
  }
});

test("G7.131 a double click in a filtered storage list withdraws one item", () => {
  const w = open([], [stack(0, ITEM.travelerSword), stack(4, ITEM.travelerSword), stack(9, ITEM.slimeJelly, 3)]);
  try {
    const pick = doc.querySelectorAll(".sta-storage select")[0] as FakeEl;
    (pick as unknown as { value: string }).value = "weapon";
    pick.fire("change");
    w.cell("storage", 0).click();
    w.wait(200);
    w.cell("storage", 0).click();
    assert.deepEqual(w.moved, ["s0x1"]);
  } finally {
    w.done();
  }
});
