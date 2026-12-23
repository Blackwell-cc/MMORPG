// (G18.73 step 1, แชมป์ E 23 ธ.ค. 2026) สวิตช์ UPCLASS_COMPACT_STATE: เซิร์ฟเวอร์ส่ง x y เป็น float32
// เครื่องผู้เล่นได้ตำแหน่งที่ปัดแล้ว (คลาดไม่เกิน 0.0005 px ในแมพกว้าง 8208 px) · ต้องไม่ทำให้ตัวเรากระตุกหรือถูกแก้เพิ่ม
// ใช้ค่าตั้งจริงของเกม (TUNING.prediction) และตัวทายกับตัววัดหน่วงตัวเดียวกับ FieldScene
import assert from "node:assert/strict";
import { test } from "node:test";
import { GAME_RULES, TUNING } from "../src/config/tuning.ts";
import { LocalPredictor } from "../src/logic/prediction.ts";
import { ServerDelay, SERVER_DELAY_DEFAULTS } from "../src/logic/server-delay.ts";

const WIDTH = 8208;
const HEIGHT = 4617;
const f32 = Math.fround;
const make = () =>
  new LocalPredictor({ speed: GAME_RULES.walkSpeed, bounds: { width: WIDTH, height: HEIGHT }, ...TUNING.prediction });

test("float32 ปัดตำแหน่งคลาดไม่เกิน 0.0005 px ทั่วแมพกว้างสุด", () => {
  let worst = 0;
  for (let x = 0; x <= WIDTH; x += 0.37) worst = Math.max(worst, Math.abs(f32(x) - x));
  assert.ok(worst <= 0.0005, `คลาดสุด ${worst}`);
  assert.ok(worst < TUNING.prediction.deadZone / 1000, "เล็กกว่าเกณฑ์ไม่แก้ตำแหน่งหลายพันเท่า");
});

test("เดินอยู่: ตำแหน่งปัดจากเซิร์ฟเวอร์ไม่ทำให้เกิดการแก้ (ไม่มีส่วนแก้ค้าง ไม่กระตุก)", () => {
  const exact = make();
  const rounded = make();
  // มุมขวาล่างของแมพ = ค่าคลาดของ float32 มากที่สุด
  for (const p of [exact, rounded]) p.reset(7900.123456, 4300.654321, 0);
  const lag = 120;
  for (let t = 16; t <= 6_000; t += 16) {
    const dir = t < 3_000 ? { x: -1, y: 0.3 } : { x: 0.2, y: -1 };
    exact.step(dir, 16, t);
    rounded.step(dir, 16, t);
    if (t % 48 === 0 && t > lag) {
      // เซิร์ฟเวอร์อยู่ตรงที่เราเคยทายไว้ lag ms ก่อน · ตัวหนึ่งได้เลขเต็ม (สวิตช์ปิด) อีกตัวได้ float32 (สวิตช์เปิด)
      const at = exact.positionAt(t - lag);
      exact.reconcile(at.x, at.y, t, lag);
      rounded.reconcile(f32(at.x), f32(at.y), t, lag);
      assert.deepEqual(rounded.pendingCorrection, { x: 0, y: 0 }, `t=${t}: ไม่มีส่วนแก้ค้าง`);
    }
  }
  assert.deepEqual(rounded.corrected, { x: 0, y: 0 }, "ไม่ได้แก้ตำแหน่งเลยตลอดทาง");
  assert.equal(rounded.x, exact.x, "ตัวเราอยู่ที่เดียวกับตอนสวิตช์ปิดทุกประการ");
  assert.equal(rounded.y, exact.y);
});

test("ยืนนิ่ง: วางตัวตรงกับเซิร์ฟเวอร์ได้ครั้งเดียว ขยับไม่เกิน 0.0005 px แล้วไม่แก้อีก", () => {
  const p = make();
  p.reset(8000.987654, 4500.123987, 0);
  for (let t = 16; t <= 1_000; t += 16) p.step({ x: 1, y: 0 }, 16, t);
  for (let t = 1_016; t <= 2_000; t += 16) p.step({ x: 0, y: 0 }, 16, t);
  const sx = f32(p.x);
  const sy = f32(p.y);
  const before = { x: p.x, y: p.y };
  let moves = 0;
  for (let t = 2_016; t <= 4_000; t += 16) {
    p.step({ x: 0, y: 0 }, 16, t);
    p.reconcile(sx, sy, t, 120);
    if (p.settleTo(sx, sy, t)) moves++;
  }
  assert.ok(moves <= 1, `วางตัวใหม่ ${moves} ครั้ง`);
  assert.ok(Math.hypot(p.x - before.x, p.y - before.y) <= 0.0005, "ขยับไม่เกิน 0.0005 px");
  assert.deepEqual(p.pendingCorrection, { x: 0, y: 0 });
});

test("ตัววัดหน่วงของเซิร์ฟเวอร์: ส่วนต่างจากการปัดไม่ถูกนับเป็นการขยับ", () => {
  const exact = new ServerDelay(SERVER_DELAY_DEFAULTS(50));
  const rounded = new ServerDelay(SERVER_DELAY_DEFAULTS(50));
  let x = 7777.777777;
  for (let i = 0; i < 200; i++) {
    const now = i * 50;
    const walking = i % 40 < 20;
    if (walking) x += 11.0000001;
    for (const d of [exact, rounded]) d.sent({ x: walking ? 1 : 0, y: 0 }, now);
    exact.observe(x, 4321.123456, now, now + 30, 80);
    rounded.observe(f32(x), f32(4321.123456), now, now + 30, 80);
  }
  assert.deepEqual(rounded.window(16), exact.window(16), "หน่วงที่วัดได้เท่ากันกับตอนสวิตช์ปิด");
});
