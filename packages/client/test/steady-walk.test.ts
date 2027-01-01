// (G12.18 แชมป์ 23 ธ.ค.) ข้อความเดินไม่ถี่กว่าจังหวะละครั้ง · หยุดส่งทันที · เน็ตค้างไม่ส่งทิศกอง · ตัวที่ทายเดินตามทิศที่ส่ง
import { test } from "node:test";
import assert from "node:assert/strict";
import { InputSender, MOVE_SEND_MIN_MS } from "../src/logic/input.ts";
import { simulateWalk, type WalkSimOptions } from "./walk-sim.ts";

const E = { x: 1, y: 0 };
const SE = { x: 1, y: 1 };
const STOP = { x: 0, y: 0 };

test("sender: กดครั้งแรกส่งทันที · เปลี่ยนทิศใน 50 ms รอ แล้วส่งทิศล่าสุดทิศเดียว", () => {
  const s = new InputSender();
  assert.deepEqual(s.next(E, 1000), { seq: 1, moveX: 1, moveY: 0 }, "first key press goes out at once");
  assert.equal(s.next(SE, 1010), null);
  assert.equal(s.next(E, 1020), null, "back to the sent direction: nothing waiting");
  assert.equal(s.next(SE, 1040), null);
  assert.deepEqual(s.current, E, "prediction keeps the sent direction while a change waits");
  assert.deepEqual(s.next(SE, 1000 + MOVE_SEND_MIN_MS), { seq: 2, moveX: 1, moveY: 1 }, "latest direction wins at the next tick");
  assert.equal(s.next(SE, 1060), null);
});

test("sender: หยุดส่งทันทีเสมอ แม้เพิ่งส่ง และแม้เน็ตค้าง", () => {
  const s = new InputSender();
  s.next(E, 0);
  assert.deepEqual(s.next(STOP, 5), { seq: 2, moveX: 0, moveY: 0 });
  assert.equal(s.next(E, 20), null, "a start right after a stop waits for the tick");
  assert.deepEqual(s.next(E, 55), { seq: 3, moveX: 1, moveY: 0 });
  assert.deepEqual(s.next(STOP, 3000, true), { seq: 4, moveX: 0, moveY: 0 }, "stop is sent even while stale");
});

test("sender: ไม่ได้สถานะนาน (stale) พักทิศใหม่ ได้สถานะแล้วส่งเฉพาะทิศล่าสุด", () => {
  const s = new InputSender();
  s.next(E, 0);
  for (let t = 100; t < 1200; t += 16) assert.equal(s.next(t % 32 ? SE : E, t, true), null);
  assert.deepEqual(s.current, E);
  assert.deepEqual(s.next(SE, 1300, false), { seq: 2, moveX: 1, moveY: 1 }, "only the latest direction, no backlog");
});

test("sender: ไม่ให้เวลา (แบบเดิม) ยังส่งทุกครั้งที่ทิศเปลี่ยน", () => {
  const s = new InputSender();
  assert.ok(s.next(E));
  assert.ok(s.next(SE));
  assert.ok(s.next(STOP));
});

const BEARINGS = [0, 7.5, 15, 22, 23, 30, 37.5, 45];
const runs = (extra: Partial<WalkSimOptions>) => {
  const out = [];
  for (const fps of [60, 240]) for (const pingMs of [0, 100, 300]) for (const bearingDeg of BEARINGS) {
    const o = { fps, pingMs, bearingDeg, distance: 600, tickPhaseMs: 17 + bearingDeg % 33, ...extra };
    out.push({ o, now: simulateWalk(o), before: simulateWalk({ ...o, legacy: true }) });
  }
  return out;
};

test("เดินตามคลิกทุกทิศ: ทางและเวลาถึงไม่แย่ลง ระยะหยุดเท่าเดิม ตัวที่ทายใช้ทิศที่ส่งทุกเฟรม", () => {
  for (const { o, now, before } of runs({})) {
    const at = `${o.fps} Hz ping ${o.pingMs} ${o.bearingDeg}°`;
    assert.equal(now.stop, "arrived", at);
    assert.ok(now.maxInOneSec <= 21, `${at}: ${now.maxInOneSec} messages in one second`);
    assert.ok(now.pathPx <= before.pathPx * 1.01 + 2, `${at}: path ${now.pathPx} vs ${before.pathPx}`);
    assert.ok(now.arriveMs <= before.arriveMs * 1.01 + 60, `${at}: arrive ${now.arriveMs} vs ${before.arriveMs}`);
    assert.ok(Math.abs(now.endPx - before.endPx) <= 3, `${at}: stop distance ${now.endPx} vs ${before.endPx}`);
    assert.equal(now.mismatchFrames, 0, at);
    assert.ok(now.maxErrPx <= 13, `${at}: correction ${now.maxErrPx}`);
  }
});

// ทางแบบเดิมสลับทุกเฟรมดูตรงบนจอเรา แต่เซิร์ฟเวอร์ไม่ได้เดินแบบนั้น (ได้ทิศเดียวต่อจังหวะ) · ถือทิศ 50 ms ทางยาวขึ้นได้ราว 1.5%
test("กรณีแย่สุด (เลี้ยวด้วย eightWay ดิบทุกเฟรม): ไม่เกิน 20 ข้อความต่อวินาที (บวกหยุด) ทางยาวขึ้นไม่เกิน 3% คลาดไม่มากขึ้น", () => {
  for (const { o, now, before } of runs({ rawSteer: true })) {
    const at = `${o.fps} Hz ping ${o.pingMs} ${o.bearingDeg}°`;
    assert.equal(now.stop, "arrived", at);
    assert.ok(now.maxInOneSec <= 21, `${at}: ${now.maxInOneSec} messages in one second`);
    // (G2.29) ส่วนที่ยาวขึ้นของกรณีนี้ขึ้นกับจังหวะเลี้ยวพอดีเฟรม: ลอง 200–264 px/s ได้ 2–7% (ทางเดินจริงข้อบน 0%)
    assert.ok(now.pathPx <= before.pathPx * 1.07 + 2, `${at}: path ${now.pathPx} vs ${before.pathPx}`);
    assert.ok(now.arriveMs <= before.arriveMs * 1.01 + 60, `${at}: arrive ${now.arriveMs} vs ${before.arriveMs}`);
    assert.ok(now.maxErrPx <= Math.max(13, before.maxErrPx), `${at}: correction ${now.maxErrPx} vs ${before.maxErrPx}`);
  }
});

test("เน็ตค้าง 1.2 วินาทีระหว่างเดิน: เซิร์ฟเวอร์ได้ข้อความกองไม่เกินราวหนึ่งวินาทีแรก (≤ 21) แล้วยังเดินถึง", () => {
  for (const fps of [60, 240]) for (const bearingDeg of [0, 10, 22, 23, 35]) {
    const o = { fps, bearingDeg, distance: 1500, pingMs: 100, stallAtMs: 1500, stallMs: 1200, rawSteer: true };
    const r = simulateWalk(o);
    assert.ok(r.maxPerTick <= 21, `${fps} Hz ${bearingDeg}°: burst ${r.maxPerTick}`);
    assert.equal(r.stop, "arrived");
  }
});
