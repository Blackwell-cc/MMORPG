// (G2.21 เจ้าของสั่ง 28 ธ.ค. 2026) เล่นด้วยนิ้ว: แป้นเดิน แตะ ปุ่ม และช่อง
import assert from "node:assert/strict";
import { test } from "node:test";
import { TOUCH_MIN, TOUCH_SPACE, STICK_ZONE, stickWidth, touchLayout } from "../src/logic/touch-layout.ts";
import { touchWanted } from "../src/logic/touch-mode.ts";
import { slotTap, touchPage } from "../src/logic/touch-slots.ts";
import { STICK, stickDir, TouchStick } from "../src/logic/touch-stick.ts";
import { TAP, TouchTaps } from "../src/logic/touch-tap.ts";

test("only a touch-first device turns it on · ?touch wins", () => {
  assert.equal(touchWanted("", false, 0), false, "คอมพิวเตอร์");
  assert.equal(touchWanted("", false, 10), false, "โน้ตบุ๊กจอสัมผัสที่ใช้เมาส์");
  assert.equal(touchWanted("", true, 5), true);
  assert.equal(touchWanted("?touch=1", false, 0), true);
  assert.equal(touchWanted("?touch=0", true, 5), false);
});

test("stick: drag any way walks that way at full length, small shakes keep the direction, release stops", () => {
  const s = new TouchStick();
  assert.equal(s.down(1, 100, 100), true);
  s.move(1, 105, 100);
  assert.deepEqual(s.dir, { x: 0, y: 0 }, "ยังไม่พ้นช่วงนิ่ง");
  s.move(1, 140, 100);
  assert.deepEqual(s.dir, { x: 1, y: 0 });
  s.move(1, 140, 104);
  assert.deepEqual(s.dir, { x: 1, y: 0 }, "นิ้วสั่น");
  s.move(1, 130, 130);
  assert.ok(Math.abs(Math.hypot(s.dir.x, s.dir.y) - 1) < 0.002);
  assert.ok(s.dir.x > 0.6 && s.dir.y > 0.6);
  assert.equal(s.down(2, 10, 10), false, "นิ้วที่สองไม่แย่ง");
  s.up(2);
  assert.ok(s.held);
  s.up(1);
  assert.deepEqual([s.dir, s.held], [{ x: 0, y: 0 }, false]);
});

test("stick: the base follows a long drag, so turning back is immediate · cancel needs a new touch", () => {
  const s = new TouchStick();
  s.down(1, 0, 0);
  s.move(1, 300, 0);
  assert.equal(Math.round(s.center.x), 300 - STICK.radius);
  s.move(1, 300 - STICK.radius - 20, 0);
  assert.deepEqual(s.dir, { x: -1, y: 0 });
  s.cancel();
  s.move(1, 400, 0);
  assert.deepEqual(s.dir, { x: 0, y: 0 });
});

test("stick directions: one of 32, never above length 1", () => {
  const seen = new Set<string>();
  for (let d = 0; d < 360; d++) {
    const v = stickDir(Math.cos((d * Math.PI) / 180) * 50, Math.sin((d * Math.PI) / 180) * 50);
    assert.ok(Math.hypot(v.x, v.y) <= 1.001);
    seen.add(`${v.x},${v.y}`);
  }
  assert.equal(seen.size, STICK.steps);
});

test("scene: tap, hold once, drag is nothing, two fingers zoom", () => {
  const t = new TouchTaps();
  t.down(1, 50, 50, 0);
  assert.equal(t.tick(TAP.holdMs - 1), undefined);
  assert.deepEqual(t.up(1), { kind: "tap", x: 50, y: 50 });
  t.down(1, 50, 50, 1000);
  assert.deepEqual(t.tick(1000 + TAP.holdMs), { kind: "hold", x: 50, y: 50 });
  assert.equal(t.tick(5000), undefined);
  assert.equal(t.up(1), undefined, "กดค้างแล้วปล่อยไม่เป็นแตะ");
  t.down(1, 0, 0, 0);
  t.move(1, 40, 0);
  assert.equal(t.up(1), undefined);
  t.down(1, 0, 0, 0);
  t.down(2, 100, 0, 0);
  assert.deepEqual(t.move(2, 100 + TAP.pinchStep, 0), { kind: "zoom", steps: 1 });
  assert.deepEqual(t.move(2, 100, 0), { kind: "zoom", steps: -1 });
  assert.equal(t.up(1), undefined);
  assert.equal(t.up(2), undefined);
  t.down(1, 0, 0, 0);
  t.cancel();
  assert.equal(t.up(1), undefined);
});

test("buttons: at least 44 px, on screen, apart from each other and from the stick at every phone size", () => {
  for (const [w, h] of [[844, 390], [667, 375], [800, 360], [390, 844], [360, 800], [360, 640], [1024, 768], [768, 1024]] as const) {
    const all = Object.entries(touchLayout(w, h));
    for (const [id, s] of all) {
      const r = s.size / 2;
      assert.ok(s.size >= TOUCH_MIN, id);
      assert.ok(s.right - r >= 4 && s.bottom - r >= 4 && w - s.right - r >= 4 && h - s.bottom - r >= 4, `${id} ออกนอกจอ ${w}x${h}`);
      const room = w >= h ? TOUCH_SPACE.landscape : TOUCH_SPACE.portrait;
      const inside = (width: number, height: number) => s.right + r <= width && s.bottom + r <= height;
      assert.ok(inside(room.width, room.height) || inside(room.rowWidth, room.rowHeight), `${id} เกินพื้นที่ที่เว้นไว้ ${w}x${h}`);
      const inStick = w - s.right - r < stickWidth(w) && s.bottom - r < STICK_ZONE.height;
      assert.ok(stickWidth(w) >= 140);
      assert.ok(!inStick, `${id} ทับแป้นเดิน ${w}x${h}`);
      for (const [other, o] of all) {
        if (other <= id || (id === "swap" && other === "talk")) continue; // ขึ้นทีละปุ่ม
        assert.ok(Math.hypot(s.right - o.right, s.bottom - o.bottom) >= r + o.size / 2 + 3, `${id} ชิด ${other} ${w}x${h}`);
      }
    }
  }
});

test("slots: two potions, skills four at a time, every filled slot can be reached", () => {
  const bar: Record<string, "skill" | "item"> = { "1": "skill", "2": "skill", "3": "skill", "4": "item", "5": "skill", "6": "skill", "7": "item", "8": "item" };
  const kind = (k: string) => bar[k];
  const a = touchPage(kind, 0), b = touchPage(kind, 1);
  assert.deepEqual(a, { skills: ["1", "2", "3", "5"], potions: ["4", "7"], pages: 2 });
  assert.deepEqual(b.skills, ["6", "8", undefined, undefined]);
  assert.deepEqual(touchPage(kind, 2), a, "วนกลับชุดแรก");
  assert.deepEqual(touchPage(() => undefined, 0), { skills: [undefined, undefined, undefined, undefined], potions: [undefined, undefined], pages: 1 });
});

test("tap a skill then a slot puts it there · the same slot again, or the remove button, takes it out", () => {
  const skill = { from: "skill", skillId: "a" } as const;
  assert.deepEqual(slotTap(skill, "3", undefined), { drop: { source: skill, to: "3" }, next: undefined });
  const at = { from: "skillSlot", key: "3", skillId: "a" } as const;
  assert.deepEqual(slotTap(skill, "3", at), { drop: { source: at, to: undefined }, next: undefined });
  assert.deepEqual(slotTap(undefined, "3", at), { next: at }, "ไม่ได้ถือ = หยิบขึ้นมาย้าย");
  assert.deepEqual(slotTap(at, "5", undefined), { drop: { source: at, to: "5" }, next: undefined });
  assert.deepEqual(slotTap(undefined, "3", undefined), { next: undefined });
  const potion = { from: "bag", itemTypeId: "p" } as const;
  assert.deepEqual(slotTap(potion, "3", at).drop, { source: potion, to: "3" }, "ยาทับช่องสกิล = แทนที่");
});
