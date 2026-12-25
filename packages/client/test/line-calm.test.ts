// (G9.95 แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) โหลดแมพข้างเคียงล่วงหน้าเริ่มเมื่อปิงนิ่ง พักเมื่อปิงสูงหรือกำลังสู้
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIGHT_HOLD_MS, LineCalm, PING_BEST_WINDOW_MS, PING_HIGH_EXTRA_MS } from "../src/logic/line-calm.ts";

test("G9.95 line calm: no real ping yet = held; the starting value (at 0) does not count", () => {
  const c = new LineCalm();
  assert.equal(c.held(0), true);
  c.ping(100, 0);
  assert.equal(c.held(10), true, "rtt ตั้งต้นยังไม่ใช่ปิงจริง");
  c.ping(92, 1000);
  assert.equal(c.held(1000), false);
});

test("G9.95 line calm: held while the last ping is more than 150 ms over the recent best (measured 994 ms then 92 ms after town > meadow)", () => {
  const c = new LineCalm();
  c.ping(92, 1000);
  c.ping(994, 3000);
  assert.equal(c.held(3000), true);
  c.ping(92 + PING_HIGH_EXTRA_MS, 5000);
  assert.equal(c.held(5000), false, "เท่าเส้นพอดี = นิ่ง");
  c.ping(324, 7000);
  assert.equal(c.held(7000), true);
  c.ping(324, 7000);
  c.ping(92, 9000);
  assert.equal(c.held(9000), false, "ค่าเดิมซ้ำไม่นับ · ปิงกลับมาต่ำ = นิ่ง");
});

test("G9.95 line calm: a far player with a steady high ping is not held for ever (best = the last 60 s only)", () => {
  const c = new LineCalm();
  c.ping(40, 1000);
  for (let t = 3000; t <= 1000 + PING_BEST_WINDOW_MS + 4000; t += 2000) c.ping(300, t);
  assert.equal(c.held(1000 + PING_BEST_WINDOW_MS + 4000), false);
});

test("G9.95 line calm: a move by us or at us holds for 3 s", () => {
  const c = new LineCalm();
  c.ping(90, 1000);
  c.fight(2000);
  assert.equal(c.held(2000), true);
  assert.equal(c.held(2000 + FIGHT_HOLD_MS - 1), true);
  assert.equal(c.held(2000 + FIGHT_HOLD_MS), false);
});

test("G9.95 line calm: fighting() is the fight part only (a high ping alone is not a fight)", () => {
  const c = new LineCalm();
  c.ping(90, 1000);
  c.ping(500, 3000);
  assert.equal(c.held(3000), true, "ปิงสูง = พัก");
  assert.equal(c.fighting(3000), false, "แต่ไม่ใช่การสู้");
  c.fight(4000);
  assert.equal(c.fighting(4000 + FIGHT_HOLD_MS - 1), true);
  assert.equal(c.fighting(4000 + FIGHT_HOLD_MS), false);
});
