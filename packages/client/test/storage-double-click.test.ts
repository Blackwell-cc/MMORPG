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
      stacks = stacks.map((s) => (s.slot === slot ? { ...s, qty: s.qty - qty } : s)).filter((s) => s.qty > 0);
      win.update(view());
    },
    onClose() {}, onDepositAll() {}, onWithdrawAll() {},
  });
  win.setBag(bag);
  win.open(view());
  const cell = (side: string, i: number) => doc.querySelectorAll(`.sta-${side} .sta-slot`)[i] as FakeEl;
  return { win, moved, cell, setBag: (next: BagLine[]) => win.setBag((bag = next)), wait: (ms: number) => (now += ms), done: () => { win.destroy(); performance.now = real; } };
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

test("G7.162 Shift and click moves half; a double click does not move half of the rest too", () => {
  const w = open([line("c", ITEM.slimeJelly, 25), line("a", ITEM.travelerSword)], [stack(2, ITEM.slimeJelly, 7)]);
  try {
    w.cell("bag", 0).fire("click", { shiftKey: true });
    w.wait(120);
    w.cell("bag", 0).fire("click", { shiftKey: true });
    assert.deepEqual(w.moved, ["cx13"]);
    w.wait(600);
    w.cell("bag", 0).fire("click", { shiftKey: true });
    w.cell("storage", 2).fire("click", { shiftKey: true });
    w.cell("bag", 1).fire("click", { shiftKey: true });
    assert.deepEqual(w.moved, ["cx13", "cx6", "s2x4", "ax1"], "ครึ่งของที่เหลือ · ถอนครึ่ง · ของชิ้นเดียวย้ายเลย");
  } finally {
    w.done();
  }
});

const press = (key: string, target: FakeEl = doc.activeElement) => {
  let reached = false;
  const seen = () => (reached = true);
  window.addEventListener("keydown", seen);
  target.fire("keydown", { key });
  window.removeEventListener("keydown", seen);
  return reached;
};
const field = () => doc.querySelectorAll(".mvbox input")[0] as FakeEl & { value: string };
const type = (text: string) => { field().value = text; field().fire("input"); };
const button = (text: string) => ([...doc.querySelectorAll(".mvbox button")] as FakeEl[]).find((b) => b.textContent === text)!;

test("G7.162 right click or Ctrl and click opens the amount box; Enter sends exactly what was typed", () => {
  const w = open([line("p", ITEM.hpPotionS, 100)], [stack(0, ITEM.slimeJelly, 60)]);
  try {
    w.cell("bag", 0).fire("contextmenu");
    let b = w.win.read().box;
    assert.deepEqual([b.open, b.title, b.qty, b.warn], [true, "ฝากกี่ชิ้น", "100", "มี 100 ชิ้น"]);
    assert.equal(doc.activeElement, field(), "พิมพ์ได้ทันที");
    type("37");
    assert.equal(press("3"), false, "ปุ่มลัดของเกมไม่ได้ยิน");
    press("Enter");
    assert.deepEqual([w.moved, w.win.read().box.open], [["px37"], false]);
    w.wait(700);
    w.cell("storage", 0).fire("click", { ctrlKey: true });
    b = w.win.read().box;
    assert.deepEqual([b.title, b.qty], ["ถอนกี่ชิ้น", "60"]);
    type("999");
    assert.deepEqual([field().value, w.win.read().box.warn], ["60", "มีแค่ 60 ชิ้น"]);
    button("ครึ่ง").click();
    assert.equal(field().value, "30");
    button("+").click();
    button("+").click();
    button("−").click();
    button("ยืนยัน").click();
    assert.deepEqual(w.moved, ["px37", "s0x31"]);
  } finally {
    w.done();
  }
});

test("G7.162 Esc closes only the box, cancel moves nothing, and a click just after does not hit the slot below", () => {
  const w = open([line("p", ITEM.hpPotionS, 100)]);
  try {
    w.cell("bag", 0).fire("contextmenu");
    assert.equal(press("Escape"), false);
    assert.deepEqual([w.win.read().box.open, w.win.isOpen], [false, true]);
    w.cell("bag", 0).click();
    assert.deepEqual(w.moved, []);
    w.wait(700);
    w.cell("bag", 0).fire("contextmenu");
    // คลิกที่สองของดับเบิลคลิกตกบนพื้นหลัง: กล่องยังอยู่
    const back = doc.querySelectorAll(".mvbox")[0] as FakeEl;
    back.click();
    assert.equal(w.win.read().box.open, true);
    button("ยกเลิก").click();
    assert.deepEqual([w.win.read().box.open, w.moved], [false, []]);
    assert.equal(press("5", doc.body), true, "กล่องปิดแล้วปุ่มเกมกลับมาทำงาน");
  } finally {
    w.done();
  }
});

test("G7.162 the three buttons choose what a plain click does for both sides; one piece always moves at once", () => {
  const w = open([line("p", ITEM.hpPotionS, 9), line("a", ITEM.travelerSword)], [stack(0, ITEM.slimeJelly, 60)]);
  try {
    const picks = [...doc.querySelectorAll(".sta-amount")] as FakeEl[];
    assert.deepEqual(picks.map((b) => b.textContent), ["ทั้งกอง", "ครึ่งกองShift", "ใส่จำนวนคลิกขวา"]);
    picks[1]!.click();
    w.cell("bag", 0).click();
    w.cell("storage", 0).click();
    assert.deepEqual(w.moved, ["px5", "s0x30"]);
    picks[2]!.click();
    assert.deepEqual(picks.map((b) => b.getAttribute("aria-pressed")), ["false", "false", "true"]);
    w.cell("bag", 1).click();
    assert.deepEqual([w.moved.at(-1), w.win.read().box.open], ["ax1", false]);
    w.wait(600);
    w.cell("bag", 0).click();
    assert.equal(w.win.read().box.open, true);
  } finally {
    w.done();
  }
});

test("G7.162 no room: the box starts at what fits and says why; it follows the bag and closes when the stack is gone", () => {
  const full = Array.from({ length: 19 }, (_, i) => stack(i, ITEM.travelerSword)).concat(stack(19, ITEM.slimeJelly, 90));
  const w = open([line("j", ITEM.slimeJelly, 50), line("k", ITEM.travelerShield, 2)], full);
  try {
    w.cell("bag", 0).fire("contextmenu");
    assert.deepEqual([field().value, w.win.read().box.warn], ["9", "คลังเหลือที่อีก 9 ชิ้น"]);
    type("");
    type("8");
    w.setBag([line("j", ITEM.slimeJelly, 4)]);
    assert.deepEqual([field().value, w.win.read().box.warn], ["4", "มีแค่ 4 ชิ้น"]);
    w.setBag([]);
    assert.equal(w.win.read().box.open, false);
    assert.deepEqual(w.moved, []);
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
