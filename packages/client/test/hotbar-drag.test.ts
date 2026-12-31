// (G2.20 แชมป์ 27 ธ.ค. 2026) ลากจากแถบลัดไม่ค้าง: นิ้วที่สอง pointerup หาย สลับหน้าต่าง และเบราว์เซอร์ลากเอง
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HotbarDrag, type DragSource } from "../src/ui/hotbar-drag.ts";

const g = globalThis as { document?: unknown; window?: unknown };
/** EventTarget ของ Node ถอดตัวฟังที่ใส่ด้วย true ไม่ออก (เบราว์เซอร์ถอดได้): แปลงเป็น { capture } */
class Target extends EventTarget {
  override removeEventListener(type: string, fn: EventListener, o?: boolean | EventListenerOptions): void {
    super.removeEventListener(type, fn, typeof o === "boolean" ? { capture: o } : o);
  }
}

const SLASH: DragSource = { from: "skillSlot", key: "1", skillId: "novice.slash" };
const SPIN: DragSource = { from: "skillSlot", key: "2", skillId: "warrior.skill1" };

function setup() {
  let ghosts = 0;
  const element = () => ({ dataset: {}, style: {}, className: "", append() {}, remove() { ghosts--; } });
  const doc = Object.assign(new Target(), { createElement: element, body: { append: () => { ghosts++; } } });
  const win = new Target();
  g.document = doc;
  g.window = win;
  const drops: [string, string | undefined][] = [];
  const drag = new HotbarDrag({ ownerDocument: doc } as unknown as HTMLElement, {
    slotAt: (x, y) => (y === 50 ? String(x / 100) : undefined),
    drop: (s, to) => drops.push([(s as { skillId: string }).skillId, to]),
  });
  const ev = (type: string, o: object) => Object.assign(new Event(type, { cancelable: true }), { button: 0, buttons: 1, pointerId: 1, isPrimary: true, clientX: 100, clientY: 50, ...o }) as unknown as PointerEvent;
  return {
    drag, drops, win, doc, ghosts: () => ghosts,
    down: (s: DragSource, o = {}) => drag.begin(ev("pointerdown", o), s),
    fire: (type: string, o = {}) => { const e = ev(type, o); doc.dispatchEvent(e); return e; },
  };
}

/** ลากช่อง 2 ออกที่ว่างได้ตามปกติ = ตัวลากไม่ค้าง */
function dragsOut(t: ReturnType<typeof setup>): void {
  t.drops.length = 0;
  t.down(SPIN, { pointerId: 9 });
  t.fire("pointermove", { pointerId: 9, clientX: 300, clientY: 300 });
  assert.equal(t.ghosts(), 1);
  t.fire("pointerup", { pointerId: 9, buttons: 0, clientX: 300, clientY: 300 });
  assert.deepEqual(t.drops, [["warrior.skill1", undefined]]);
  assert.equal(t.ghosts(), 0);
}

test("ลากออกที่ว่าง ลากไปช่องอื่น และคลิกเฉย ๆ", () => {
  const t = setup();
  dragsOut(t);
  t.drops.length = 0;
  t.down(SLASH);
  t.fire("pointermove", { clientX: 400 });
  t.fire("pointerup", { clientX: 400, buttons: 0 });
  t.down(SLASH);
  t.fire("pointerup", { buttons: 0 });
  assert.deepEqual(t.drops, [["novice.slash", "4"]]);
});

test("ลากที่ขาดกลางทาง (pointercancel สลับหน้าต่าง ซ่อนแท็บ ปล่อยนอกหน้าต่าง) ไม่เปลี่ยนแถบ และลากครั้งต่อไปได้ทันที", () => {
  const cuts: Record<string, (t: ReturnType<typeof setup>) => unknown> = {
    pointercancel: (t) => t.fire("pointercancel"),
    blur: (t) => t.win.dispatchEvent(new Event("blur")),
    visibilitychange: (t) => t.fire("visibilitychange"),
    "ปุ่มไม่ได้กดแล้ว": (t) => t.fire("pointermove", { buttons: 0, clientX: 500 }),
    "pointerup หาย": () => undefined,
  };
  for (const [name, cut] of Object.entries(cuts)) {
    const t = setup();
    t.down(SLASH);
    t.fire("pointermove", { clientX: 300, clientY: 300 });
    assert.equal(t.ghosts(), 1, name);
    cut(t);
    assert.deepEqual(t.drops, [], name);
    dragsOut(t);
  }
});

test("นิ้วที่สองไม่แทรกและไม่จบลากของนิ้วแรก", () => {
  const t = setup();
  t.down(SLASH);
  t.fire("pointermove", { clientX: 300, clientY: 300 });
  t.down(SPIN, { pointerId: 2, isPrimary: false });
  t.fire("pointerup", { pointerId: 2, isPrimary: false, buttons: 0 });
  assert.deepEqual(t.drops, []);
  t.fire("pointerup", { clientX: 300, clientY: 300, buttons: 0 });
  assert.deepEqual(t.drops, [["novice.slash", undefined]]);
});

test("ระหว่างลาก เบราว์เซอร์ไม่ลากรูป ไม่เลือกตัวหนังสือ ไม่เปิดเมนูกดค้าง · ช่องลัดไม่ให้นิ้วเลื่อนหน้า", () => {
  const t = setup();
  const stopped = () => ["dragstart", "selectstart", "contextmenu"].map((type) => t.fire(type).defaultPrevented);
  assert.deepEqual(stopped(), [false, false, false]);
  t.down(SLASH);
  assert.deepEqual(stopped(), [true, true, true]);
  t.fire("pointerup", { buttons: 0 });
  assert.deepEqual(stopped(), [false, false, false]);
  const css = readFileSync(new URL("../src/art/hud/assets.ts", import.meta.url), "utf8");
  assert.match(css, /\.ahud-hit\[data-key\]\{touch-action:none/);
});

test("(G7.159) ลากกองในกระเป๋า: ช่องลัดก่อน นอกแถบส่งต่อให้กระเป๋า · จบหรือยกเลิกเลิกเน้นช่องเสมอ", () => {
  const t = setup();
  const log: unknown[] = [];
  const drag = new HotbarDrag({ ownerDocument: t.doc } as unknown as HTMLElement, {
    slotAt: (x, y) => (y === 50 ? String(x / 100) : undefined),
    drop: (s, to) => log.push(["bar", (s as { itemTypeId: string }).itemTypeId, to]),
    bag: { over: (x) => log.push(["over", x]), end: () => log.push("end"), drop: (id, x, y) => log.push(["bag", id, x, y]), held: () => log.push("held") },
  });
  const down = () => drag.begin(Object.assign(new Event("pointerdown"), { button: 0, buttons: 1, pointerId: 1, isPrimary: true, clientX: 100, clientY: 300 }) as unknown as PointerEvent, { from: "bag", itemTypeId: "potion.x", stackId: "p1" });
  down();
  t.fire("pointermove", { clientX: 300, clientY: 300 });
  assert.equal(drag.dragging, true);
  t.fire("pointerup", { clientX: 300, clientY: 300, buttons: 0 });
  assert.deepEqual(log, [["over", 300], "end", ["bag", "p1", 300, 300]]);
  log.length = 0;
  down();
  t.fire("pointermove", { clientX: 200, clientY: 50 });
  t.fire("pointerup", { clientX: 200, clientY: 50, buttons: 0 });
  assert.deepEqual(log, [["over", 200], "end", ["bar", "potion.x", "2"]]);
  log.length = 0;
  down();
  t.fire("pointermove", { clientX: 300, clientY: 300 });
  t.win.dispatchEvent(new Event("blur"));
  assert.deepEqual(log, [["over", 300], "end"]);
  assert.equal(drag.dragging, false);
});
