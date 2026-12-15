// แสงจุดคลิกเดิน V96.4: ผลของคำสั่งเดินและอายุแสง (ลูกทีม ง 14 ธ.ค.) · logic/walk-marker.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { MEADOW_01, TOWN_01 } from "@upclass/shared/data/maps.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { compileCollision, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { ClickMover, type ClickMoveRecord } from "../src/logic/click-move.ts";
import { WALK_MARKER, WalkMarkers, classifyWalk } from "../src/logic/walk-marker.ts";

const meadow = compileCollision(MEADOW_01);
const town = compileCollision(TOWN_01);
const P = (x: number, y: number) => ({ x, y });

/** คลิกพื้นแบบเดียวกับฉาก: start แล้วจัดผลจากทางที่ได้ */
function clickOn(world: CollisionWorld, from: { x: number; y: number }, clicked: { x: number; y: number }) {
  const mover = new ClickMover({ radius: PLAYER.bodyRadius });
  mover.setWorld(world);
  const ok = mover.start(from, { ...clicked, kind: "ground" }, 0);
  const grid = mover.grid()!;
  return { ok, mover, c: classifyWalk((p) => grid.cellOf(p), clicked, ok ? mover.route : undefined) };
}

test("จัดผล: จุดตัวอย่างของ Codex บนแมพจริง (สะพาน = direct · คลิกน้ำ = adjusted ที่ฝั่ง · ลานหมู่บ้าน = direct)", () => {
  const bridge = clickOn(meadow, P(4312, 2312), P(4568, 2312));
  assert.deepEqual(bridge.c, { result: "direct", x: 4568, y: 2312 });
  const bank = clickOn(meadow, P(4216, 2072), P(4500, 2110));
  assert.deepEqual(bank.c, { result: "adjusted", x: 4456, y: 2072 });
  const square = clickOn(town, P(3672, 1368), P(3960, 1368));
  assert.deepEqual(square.c, { result: "direct", x: 3960, y: 1368 });
});

test("จัดผล: คลิกกลางช่องอื่นในช่องเดียวกัน = direct (ปลายทางเลื่อนเข้ากลางช่อง) · หาทางไม่ได้ = no-route ที่จุดคลิก", () => {
  const near = clickOn(meadow, P(4312, 2312), P(4570, 2318));
  assert.equal(near.c.result, "direct");
  assert.deepEqual([near.c.x, near.c.y], [4568, 2312]);
  // กล่องปิดรอบตัว (เฉพาะในการทดสอบ ไม่ใช่ของในแมพ): จุดคลิกไกลเกินวงค้น = ไม่มีที่ไปได้
  const boxed: CollisionWorld = {
    width: meadow.width,
    height: meadow.height,
    circles: [],
    rects: [
      { x0: 900, y0: 900, x1: 1300, y1: 940 },
      { x0: 900, y0: 1260, x1: 1300, y1: 1300 },
      { x0: 900, y0: 900, x1: 940, y1: 1300 },
      { x0: 1260, y0: 900, x1: 1300, y1: 1300 },
    ],
  };
  const none = clickOn(boxed, P(1100, 1100), P(2400, 1100));
  assert.equal(none.ok, false);
  assert.equal(none.mover.lastStop, "no-route");
  assert.deepEqual(none.c, { result: "no-route", x: 2400, y: 1100 });
});

const cell = (p: { x: number; y: number }) => Math.floor(p.y / 16) * 1000 + Math.floor(p.x / 16);

test("อายุแสง: หมดที่ durationS ของตัววาด (0.42 วินาที) · คลิกถี่เก็บได้ 3 จุด แต่ละจุดจางตามเวลาของตัวเอง", () => {
  assert.equal(WALK_MARKER.durationS, 0.42);
  const w = new WalkMarkers();
  const a = w.click({}, P(10, 10), [P(0, 0), P(10, 10)], cell, 1000);
  assert.equal(a.result, "direct");
  assert.deepEqual(w.live(1000 + 419).map((m) => m.id), [a.id]);
  assert.deepEqual(w.live(1000 + 420), []);
  // คลิกห่างกัน 100 ms สี่ครั้ง: ครั้งแรกถูกตัดเมื่อครั้งที่สี่มา ที่เหลือหมดตามเวลาของตัวเอง
  const ids = [0, 100, 200, 300].map((dt) => w.click({}, P(dt, 0), [P(0, 0), P(dt, 0)], cell, 2000 + dt).id);
  assert.deepEqual(w.live(2300).map((m) => m.id), ids.slice(1));
  assert.deepEqual(w.live(2100 + 420).map((m) => m.id), ids.slice(2));
  assert.deepEqual(w.live(2300 + 420), []);
});

test("ติดจริง: กากบาทครั้งเดียวที่จุดหมายล่าสุด แม้แสงคลิกหายไปแล้ว · คำสั่งเก่าและเหตุอื่นไม่มีกากบาท", () => {
  const w = new WalkMarkers();
  const first = {};
  const latest = {};
  w.click(first, P(100, 100), [P(0, 0), P(96, 96)], cell, 0);
  // เปลี่ยนใจ: ClickMover หยุดคำสั่งเก่าด้วย replaced ก่อนเริ่มคำสั่งใหม่
  assert.equal(w.stopped(first, "replaced", 50), undefined);
  w.click(latest, P(500, 300), [P(96, 96), P(504, 296)], cell, 50);
  assert.deepEqual(w.destination, P(504, 296));
  // blocked ของคำสั่งเก่า (มาช้า) ไม่นับ
  assert.equal(w.stopped(first, "blocked", 700), undefined);
  // แสงคลิกหายแล้ว (เกิน 0.42 วินาที) แต่ติดจริงตอน 1.4 วินาที: กากบาทที่จุดหมายล่าสุด
  assert.deepEqual(w.live(1400), []);
  const cross = w.stopped(latest, "blocked", 1400);
  assert.deepEqual(cross && { result: cross.result, x: cross.x, y: cross.y }, { result: "blocked", x: 504, y: 296 });
  assert.equal(w.destination, undefined);
  assert.equal(w.stopped(latest, "blocked", 1500), undefined, "ครั้งเดียว");
  for (const reason of ["arrived", "keys", "dialog", "dash", "down", "disconnected"] as const) {
    const token = {};
    w.click(token, P(10, 10), [P(0, 0), P(8, 8)], cell, 3000);
    assert.equal(w.stopped(token, reason, 3100), undefined, reason);
    assert.equal(w.destination, undefined, reason);
    assert.equal(w.stopped(token, "blocked", 3200), undefined, `${reason} แล้วไม่มี blocked ตามมา`);
  }
  assert.deepEqual(
    w.log.filter((e) => e.result === "blocked").map((e) => e.at),
    [1400],
  );
});

test("หาทางไม่ได้: กากบาทที่จุดคลิก ไม่มีจุดหมาย · ย้ายแมพล้างทั้งภาพและจุดหมาย", () => {
  const w = new WalkMarkers();
  const m = w.click({}, P(40, 50), undefined, cell, 0);
  assert.deepEqual({ result: m.result, x: m.x, y: m.y }, { result: "no-route", x: 40, y: 50 });
  assert.equal(w.destination, undefined);
  const token = {};
  w.click(token, P(10, 10), [P(0, 0), P(8, 8)], cell, 100);
  assert.equal(w.live(150).length, 2);
  w.stopped(token, "map", 160);
  assert.deepEqual(w.live(160), []);
  assert.equal(w.destination, undefined);
  const t2 = {};
  w.click(t2, P(10, 10), [P(0, 0), P(8, 8)], cell, 200);
  w.stopped(t2, "transfer", 210);
  assert.deepEqual(w.live(210), []);
});

test("ต่อกับ ClickMover จริง: ตัวไม่ขยับเกิน stuckMs = blocked → กากบาท · ถึงแล้ว = ไม่มีกากบาท", () => {
  const mover = new ClickMover({ radius: PLAYER.bodyRadius });
  mover.setWorld(meadow);
  const w = new WalkMarkers();
  mover.onStop = (rec: Readonly<ClickMoveRecord>) => void w.stopped(rec, rec.stop!, rec.stoppedAt!);
  const grid = mover.grid()!;
  const from = P(4312, 2312);
  const go = (to: { x: number; y: number }, now: number) => {
    assert.equal(mover.start(from, { ...to, kind: "ground" }, now), true);
    w.click(mover.log[mover.log.length - 1]!, to, mover.route, (p) => grid.cellOf(p), now);
  };
  // ติด: ส่งตำแหน่งเดิมทุกเฟรม (เหมือนเซิร์ฟเวอร์และตัวทายกันไว้)
  go(P(4568, 2312), 0);
  for (let t = 16; t <= 700 && mover.active; t += 16) mover.steer(from, t);
  assert.equal(mover.lastStop, "blocked");
  assert.deepEqual(
    w.log.map((e) => [e.result, e.x, e.y]),
    [
      ["direct", 4568, 2312],
      ["blocked", 4568, 2312],
    ],
  );
  // ถึงแล้ว: ไม่มีกากบาท
  go(P(4330, 2312), 1000);
  mover.steer(P(4328, 2312), 1016);
  assert.equal(mover.lastStop, "arrived");
  assert.equal(w.log.filter((e) => e.result === "blocked").length, 1);
});

test("หน้าเว็บค้าง: blocked ที่มากับเฟรมห่างจากเฟรมก่อนเกิน 250 ms ไม่ใช่ติดจริง = ไม่มีกากบาท ลืมจุดหมาย นับไว้", () => {
  assert.equal(WALK_MARKER.stallGapMs, 250);
  const w = new WalkMarkers();
  const token = {};
  w.click(token, P(300, 0), [P(0, 0), P(296, 0)], cell, 0);
  assert.equal(w.stopped(token, "blocked", 900, 700), undefined);
  assert.equal(w.destination, undefined);
  assert.equal(w.stalledBlocked, 1);
  assert.deepEqual(w.log.map((e) => e.result), ["direct"]);
  // เฟรมปกติ (16 ms) = ติดจริง กากบาทเหมือนเดิม
  const t2 = {};
  w.click(t2, P(300, 0), [P(0, 0), P(296, 0)], cell, 1000);
  assert.equal(w.stopped(t2, "blocked", 1700, 16)?.result, "blocked");
  assert.equal(w.stalledBlocked, 1);
});

test("ต่อกับ ClickMover จริง: หน้าเว็บค้าง 0.7 วินาทีกลางทาง ClickMover เดินต่อ (G2.9) ไม่หยุดและไม่มีกากบาท", () => {
  const mover = new ClickMover({ radius: PLAYER.bodyRadius });
  mover.setWorld(meadow);
  const w = new WalkMarkers();
  let gap = 0;
  mover.onStop = (rec: Readonly<ClickMoveRecord>) => void w.stopped(rec, rec.stop!, rec.stoppedAt!, gap);
  const grid = mover.grid()!;
  let p = P(4312, 2312);
  const to = P(4568, 2312);
  assert.equal(mover.start(p, { ...to, kind: "ground" }, 0), true);
  w.click(mover.log[mover.log.length - 1]!, to, mover.route, (q) => grid.cellOf(q), 0);
  let t = 0;
  // เดินปกติที่จอเร็ว (~240 เฟรมต่อวินาที ขยับเฟรมละ ~0.9 px น้อยกว่าเกณฑ์ขยับ 3 px ของ ClickMover)
  // ClickMover นับว่าขยับเมื่อห่างจุดที่จำไว้เกิน 3 px: หยุดลูปหลังเฟรมที่เพิ่งจำจุดใหม่ (ค้างตอนนั้น = ขยับไม่ถึง 3 px ก่อนค้าง)
  let mark = p;
  for (let i = 0; i < 200; i++) {
    t += 4;
    gap = 4;
    const moved = Math.hypot(p.x - mark.x, p.y - mark.y) > 3;
    if (moved) mark = p;
    const d = mover.steer(p, t);
    p = P(p.x + d.x * 0.9, p.y + d.y * 0.9);
    if (moved && i > 40) break;
  }
  assert.equal(mover.active, true);
  // ค้าง 700 ms: เฟรมถัดไปยังไม่ทันขยับ · เดิม ClickMover เห็นว่าไม่ขยับเกิน 600 ms แล้วหยุดเป็น blocked
  // (G2.9) เฟรมเดียวนับเวลาติดได้ไม่เกิน 100 ms: เดินต่อ ไม่หยุด จึงไม่มีกากบาทตั้งแต่ต้น (ตัวกันกากบาทหลังค้างของแสงจุดคลิกยังอยู่)
  t += 700;
  gap = 700;
  mover.steer(p, t);
  assert.equal(mover.active, true);
  assert.equal(mover.lastStop, undefined);
  assert.deepEqual(w.log.map((e) => e.result), ["direct"]);
  assert.equal(w.stalledBlocked, 0);
});
