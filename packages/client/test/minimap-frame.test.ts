// กรอบมุมกล้องบนมินิแมป A (V80 · ลูกทีม ค รอบ 10)
import { test } from "node:test";
import assert from "node:assert/strict";
import { MINI_PORT, MINI_VIEW_FRAME, clipToPort, miniPoint, miniProjection, miniViewRect } from "../src/art/hud/hud-math.ts";
import { cameraScale } from "../src/logic/camera-zoom.ts";

/** แมพใหญ่ v64 ขนาดเดียวกับทุ่งและเมือง */
const WORLD = { width: 7680, height: 4320 };
const SELF = { x: 3840, y: 2160 };

/** ส่วนที่กล้องเห็นเมื่อจอเกมกว้าง × สูงพิกเซล ที่ระดับซูม percent และกล้องอยู่กลางตัวเรา (แบบ cam.worldView) */
function viewAt(percent: number, screen = { width: 1920, height: 1080 }, center = SELF) {
  const s = cameraScale(percent);
  const width = screen.width / s;
  const height = screen.height / s;
  return { x: center.x - width / 2, y: center.y - height / 2, width, height };
}

const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} ≈ ${b}`);

test("แบบกรอบตาม radar() ของ Codex: เส้น #f9e5aa กว้าง 2/512 ของแผนที่ นอกกรอบทึบ #071c2470", () => {
  assert.equal(MINI_VIEW_FRAME.line, "#f9e5aa");
  assert.equal(MINI_VIEW_FRAME.dim, "#071c2470");
  near(MINI_VIEW_FRAME.width, (2 * MINI_PORT.width) / 512);
});

test("กรอบ = ส่วนที่กล้องเห็นผ่านการวางแผนที่เดียวกับจุดบนมินิแมป · กลางกรอบตรงลูกศรตัวเรา", () => {
  const pr = miniProjection(WORLD, SELF, 2);
  const view = viewAt(100);
  const r = miniViewRect(view, pr)!;
  const tl = miniPoint({ x: view.x, y: view.y }, pr);
  const br = miniPoint({ x: view.x + view.width, y: view.y + view.height }, pr);
  near(r.x, tl.x);
  near(r.y, tl.y);
  near(r.x + r.w, br.x);
  near(r.y + r.h, br.y);
  const me = miniPoint(SELF, pr);
  near(r.x + r.w / 2, me.x);
  near(r.y + r.h / 2, me.y);
});

test("ซูมกล้อง 100% → 150%: กรอบเล็กลงเหลือ 100/150 ทั้งกว้างและสูง กลางเดิม", () => {
  const pr = miniProjection(WORLD, SELF, 2);
  const a = miniViewRect(viewAt(100), pr)!;
  const b = miniViewRect(viewAt(150), pr)!;
  near(b.w / a.w, 100 / 150);
  near(b.h / a.h, 100 / 150);
  near(b.x + b.w / 2, a.x + a.w / 2);
  near(b.y + b.h / 2, a.y + a.h / 2);
  // ที่ 100% จอ 1920 เห็นโลกกว้าง 1920 / 0.805 · 1366 เห็น 1366 / 0.805
  near(viewAt(100).width, 1920 / 0.805, 1e-9);
  near(viewAt(100, { width: 1366, height: 768 }).width, 1366 / 0.805, 1e-9);
});

test("ปุ่ม +/− มินิแมป: กรอบขยาย/ย่อตามซูมมินิแมป · ซูม 1 เห็นทั้งแมพ กรอบเล็กสุด", () => {
  const z2 = miniViewRect(viewAt(100), miniProjection(WORLD, SELF, 2))!;
  const z25 = miniViewRect(viewAt(100), miniProjection(WORLD, SELF, 2.5))!;
  const z1 = miniViewRect(viewAt(100), miniProjection(WORLD, SELF, 1))!;
  near(z25.w / z2.w, 2.5 / 2);
  near(z1.w / z2.w, 1 / 2);
  // ทั้งแมพ: กรอบอยู่ในช่องทั้งหมด
  assert.deepEqual(clipToPort(z1), z1);
});

test("กรอบเกินขอบช่องถูกตัด · อยู่นอกช่องทั้งหมด = ไม่วาด · ค่าที่อ่านไม่ได้ = ไม่วาด", () => {
  const port = { width: 100, height: 50 };
  assert.deepEqual(clipToPort({ x: -10, y: 10, w: 40, h: 60 }, port), { x: 0, y: 10, w: 30, h: 40 });
  assert.equal(clipToPort({ x: 120, y: 0, w: 10, h: 10 }, port), undefined);
  const pr = miniProjection(WORLD, SELF, 2);
  assert.equal(miniViewRect(undefined, pr), undefined);
  assert.equal(miniViewRect({ x: 0, y: 0, width: 0, height: 10 }, pr), undefined);
  assert.equal(miniViewRect({ x: Number.NaN, y: 0, width: 10, height: 10 }, pr), undefined);
  // ตัวเราอยู่มุมแมพ: มินิแมปชิดมุม (ไม่เลื่อนเลยขอบ) กรอบยังเป็นส่วนที่กล้องเห็นจริง
  const corner = { x: 300, y: 200 };
  const prc = miniProjection(WORLD, corner, 2);
  const view = { x: 0, y: 0, width: 1920 / 0.805, height: 1080 / 0.805 };
  const r = miniViewRect(view, prc)!;
  near(r.x, prc.ox);
  near(r.y, prc.oy);
  assert.ok(clipToPort(r), "frame visible in the corner");
});
