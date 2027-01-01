// (G12.22) AUTO เก็บของไวเหมือนเดินเก็บเอง: หลายชิ้นในรอบเดียว ไม่หยุดเดิน ไม่รอคำตอบ ไม่ขอซ้ำ ไม่เกินที่ห้องรับ
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { AUTO_DEFAULT, distance, huntOrder, type Point } from "../src/logic/auto-hunt.ts";
import { PICKUP_RANGE } from "@upclass/shared";
import { LOOT_BATCH, LOOT_GAP_MS, LOOT_ROOM_REACH, touchedDrops, touches, wantsDrop, type AutoDrop } from "../src/logic/auto-loot.ts";
import { CONTACT_RADIUS, WalkPickup } from "../src/logic/walk-pickup.ts";

const src = (p: string) => readFileSync(new URL("../src/" + p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const drop = (id: string, x: number, y = 0): AutoDrop => ({ id, x, y, gear: false });

test("takes everything the feet touch at once, nearest first, up to one batch", () => {
  const pile = [drop("far", CONTACT_RADIUS + 1), drop("b", 20), drop("a", 5), drop("edge", CONTACT_RADIUS)];
  const at = { x: 0, y: 0 };
  assert.deepEqual(touchedDrops(at, at, pile), ["a", "b", "edge"]);
  assert.equal(touchedDrops(at, at, Array.from({ length: 30 }, (_, i) => drop("d" + i, i / 10))).length, LOOT_BATCH);
  assert.equal(touchedDrops(at, at, []).length, 0);
});

test("the foot on screen counts while the room still lags behind, but never where the room would refuse", () => {
  const d = { x: 0, y: 0 };
  assert.ok(touches(d, { x: 30, y: 0 }, { x: -44, y: 0 }), "0.2 s behind");
  assert.ok(touches(d, { x: 90, y: 0 }, { x: 30, y: 0 }), "the room says we stand on it");
  assert.equal(touches(d, { x: 0, y: 0 }, { x: LOOT_ROOM_REACH + 1, y: 0 }), false);
  assert.equal(touches(d, { x: 45, y: 0 }, { x: 45, y: 0 }), false, "same contact distance as walking by hand");
  assert.ok(LOOT_ROOM_REACH < PICKUP_RANGE);
});

test("equipment and other loot follow their own ticks", () => {
  assert.equal(wantsDrop({ gear: false, loot: true }, true), false);
  assert.equal(wantsDrop({ gear: false, loot: true }, false), true);
  assert.equal(wantsDrop({ gear: true, loot: false }, false), false);
});

/** ห้องเห็นตัวเราช้ากว่าจอเท่านี้ (วัดในเกมจริงบนเครื่องเดียวกัน) */
const FRAME = 1000 / 60, ANSWER = 90, LAG = 120;
/** ของ 10 ชิ้นรอบจุดที่มอนตาย (วงรัศมีราว 90) เหมือนฝูงเล็กตายพร้อมกัน */
const PILE: AutoDrop[] = [[30, 10], [58, -22], [84, 14], [110, -30], [132, 8], [120, 46], [92, 60], [62, 44], [40, -48], [150, -20]].map(([x, y], i) => drop("d" + i, x!, y!));
type Run = { ms: number; sent: string[]; perSecond: number; stoppedMs: number };
function play(pile: readonly AutoDrop[], mode: "old" | "new" | "hand"): Run {
  const me: Point = { x: 0, y: 0 };
  const left = new Map(pile.map((d) => [d.id, d]));
  const asked = new Map<string, number>();
  const times: number[] = [], sent: string[] = [];
  const walk = new WalkPickup();
  const track: Point[] = [];
  let goal: (Point & { gap: number }) | undefined, next = 0, lootAt = 0, stoppedMs = 0, now = 0;
  const ask = (id: string) => { asked.set(id, now); sent.push(id); times.push(now); };
  const decide = (room: Point, drops: AutoDrop[], feet?: Point) => huntOrder({ me: room, feet, anchor: room, config: { ...AUTO_DEFAULT, roam: true }, mage: false, mobs: [], drops, ready: [], avoid: () => false, clear: () => true });
  for (; now < 60_000 && left.size; now += FRAME) {
    for (const [id, at] of asked) if (now - at >= ANSWER) { left.delete(id); asked.delete(id); }
    const open = [...left.values()].filter((d) => !asked.has(d.id));
    track.push({ ...me });
    const room = track[Math.max(0, track.length - 1 - Math.round(LAG / FRAME))]!;
    if (mode === "hand") {
      // คนเดินไปชิ้นใกล้สุดที่ยังไม่ได้ขอ ไม่หยุด · เกมขอให้เองทีละชิ้นต่อ 125 ms
      const id = walk.next(now, room, open);
      if (id) ask(id);
      const to = [...left.values()].filter((d) => !asked.has(d.id)).sort((a, b) => distance(me, a) - distance(me, b))[0];
      goal = to && { ...to, gap: 0 };
    } else if (mode === "old") {
      if (now >= next) {
        next = now + 140;
        const o = decide(room, [...left.values()]);
        if (o.kind === "pickup") { goal = undefined; if (!asked.has(o.id)) ask(o.id); }
        else goal = o.kind === "approach" ? { ...o.point, gap: o.gap } : undefined;
      }
    } else {
      if (now >= lootAt) {
        const touched = touchedDrops(me, room, open);
        touched.forEach(ask);
        if (touched.length) { lootAt = now + LOOT_GAP_MS; next = now; }
      }
      if (now >= next) {
        next = now + 140;
        const o = decide(room, open.filter((d) => !asked.has(d.id)), me);
        if (o.kind === "pickup") next = lootAt;
        else goal = o.kind === "approach" ? { ...o.point, gap: o.gap } : undefined;
      }
    }
    const d = goal ? distance(me, goal) : 0;
    if (goal && d > goal.gap) {
      const step = Math.min(d, (PLAYER.walkSpeed * FRAME) / 1000);
      me.x += ((goal.x - me.x) / d) * step;
      me.y += ((goal.y - me.y) / d) * step;
    } else if (open.some((x) => !asked.has(x.id))) stoppedMs += FRAME;
  }
  const perSecond = Math.max(...times.map((t) => times.filter((u) => u >= t && u < t + 1000).length));
  return { ms: Math.round(now), sent, perSecond, stoppedMs: Math.round(stoppedMs) };
}

test("ten pieces on the ground: at least as fast as walking over them by hand, no stops, each asked once", (t) => {
  const old = play(PILE, "old"), now = play(PILE, "new"), hand = play(PILE, "hand");
  t.diagnostic(`10 pieces spread out: before ${old.ms} ms (standing ${old.stoppedMs}), now ${now.ms} ms (standing ${now.stoppedMs}), by hand ${hand.ms} ms`);
  for (const r of [old, now, hand]) assert.equal(r.sent.length, 10);
  assert.equal(new Set(now.sent).size, 10, "never asked twice");
  assert.ok(now.ms <= hand.ms, `${now.ms} <= ${hand.ms}`);
  assert.ok(now.ms < old.ms * 0.6, `${now.ms} vs ${old.ms}`);
  // (G2.29) AUTO คิดทุก 140 ms: เดินเร็วขึ้นถึงชิ้นก่อนรอบคิดถัดไปได้ 1–2 เฟรม · รวมแล้วต้องไม่ถึงหนึ่งเฟรมต่อชิ้น
  assert.ok(now.stoppedMs < PILE.length * FRAME, `no stop per piece: ${now.stoppedMs} ms`);
});

test("ten pieces in one heap: all asked within two batches", (t) => {
  const heap = PILE.map((d, i) => ({ ...d, x: 60 + (i % 3) * 5, y: (i % 2) * 6 }));
  const old = play(heap, "old"), now = play(heap, "new"), hand = play(heap, "hand");
  t.diagnostic(`10 pieces in one heap: before ${old.ms} ms, now ${now.ms} ms, by hand ${hand.ms} ms`);
  assert.ok(now.ms <= hand.ms && now.ms < old.ms / 2);
  assert.equal(new Set(now.sent).size, now.sent.length);
});

test("a huge heap stays far below the room's message limit (200 per second)", () => {
  const heap = Array.from({ length: 200 }, (_, i) => drop("d" + i, 40 + (i % 7), i % 5));
  const r = play(heap, "new");
  assert.equal(r.sent.length, 200);
  assert.equal(new Set(r.sent).size, 200);
  assert.ok(r.perSecond <= (1000 / LOOT_GAP_MS) * LOOT_BATCH, String(r.perSecond));
  assert.ok((1000 / LOOT_GAP_MS) * LOOT_BATCH <= 50);
});

test("wiring: a pickup order neither cancels the walk nor lets go of the target; asked pieces leave the plan", () => {
  const field = src("scenes/FieldScene.ts"), control = src("scenes/auto-control.ts");
  const hunt = field.slice(field.indexOf("  private huntInput("), field.indexOf("  private castAutoBuff("));
  assert.ok(hunt.indexOf(`order.kind === "pickup"`) < hunt.indexOf("this.releaseRanged()"), "handled before anything is let go");
  assert.match(hunt, /if \(order\.kind === "pickup"\) \{\s*this\.tryPickup\(now, order\.id\);\s*return true;\s*\}/);
  assert.equal(hunt.match(/tryPickup/g)?.length, 1);
  assert.match(control, /this\.avoid\.has\(id\) \|\| this\.host\.requested\(id\)\) return;/);
  assert.match(field, /requested: id => this\.claimedDrops\.has\(id\) \|\| !!this\.pendingPickups\.find\(p => p\.dropId === id\)/);
});
