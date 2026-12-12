// วัดความเร็วตารางช่องใน collision.ts เทียบโค้ดเดิม (ไล่ทุกชิ้น) · เจ้าของไฟล์: ลูกทีม ก (13 ธ.ค. 2026)
// ไม่อยู่ใน npm test (ชื่อไม่ลงท้าย .test.ts) · รันเอง:
//   npx tsx --test packages/shared/test/rules/collision.bench.ts
// ผลถูกต้องทุกบิตตรวจใน collision-grid.test.ts
import { test } from "node:test";
import { performance } from "node:perf_hooks";
import { MEADOW_01, TOWN_01, type MapLayout } from "../../src/data/maps.ts";
import { GRID_CELL, buildCollisionGrid, compileCollision, isBlocked, moveBody, nearestFree, pushOut, type CollisionWorld } from "../../src/rules/collision.ts";
import { createRng } from "../../src/rules/random.ts";
import { refIsBlocked, refMoveBody, refNearestFree, refPushOut } from "./collision-reference.ts";

/** ก้าว 4–34 พิกเซล ครึ่งหนึ่งชิดของกีดขวาง (แบบที่เกมใช้จริง) */
function samples(w: CollisionWorld, n: number, seed: number) {
  const rng = createRng(seed);
  const out: { x: number; y: number; dx: number; dy: number; r: number }[] = [];
  while (out.length < n) {
    const r = rng() < 0.5 ? 16 : 22;
    let x = 40 + rng() * (w.width - 80);
    let y = 40 + rng() * (w.height - 80);
    let a = rng() * 2 * Math.PI;
    if (out.length % 2 === 1 && w.circles.length > 0) {
      const c = w.circles[Math.floor(rng() * w.circles.length)]!;
      x = c.x + Math.cos(a) * (c.r + r + 6);
      y = c.y + Math.sin(a) * (c.r + r + 6);
      a += Math.PI;
    }
    if (refIsBlocked(w, x, y, r)) continue;
    const len = 4 + rng() * 30;
    out.push({ x, y, dx: Math.cos(a) * len, dy: Math.sin(a) * len, r });
  }
  return out;
}

/** เวลาเฉลี่ยต่อครั้ง (µs) อุ่นเครื่องก่อน สลับลำดับกันไม่ให้ตัวแรกเสียเปรียบ */
function timeIt(n: number, fn: () => void, reps = 3): number {
  fn();
  const t0 = performance.now();
  for (let k = 0; k < reps; k++) fn();
  return ((performance.now() - t0) * 1000) / (n * reps);
}

function bench(layout: MapLayout) {
  const w = compileCollision(layout);
  const ss = samples(w, 3000, 33);
  const rng = createRng(8);
  const deep = Array.from({ length: 60 }, () => {
    const c = w.circles[Math.floor(rng() * w.circles.length)]!;
    return { x: c.x, y: c.y, r: rng() < 0.5 ? 16 : 22 };
  });
  const rows: [string, number, number][] = [];
  const pair = (label: string, n: number, oldFn: () => void, newFn: () => void) => {
    newFn();
    const before = timeIt(n, oldFn);
    const after = timeIt(n, newFn);
    rows.push([label, before, after]);
  };
  pair("moveBody", ss.length, () => ss.forEach((s) => refMoveBody(w, s.x, s.y, s.dx, s.dy, s.r)), () => ss.forEach((s) => moveBody(w, s.x, s.y, s.dx, s.dy, s.r)));
  pair("pushOut", ss.length, () => ss.forEach((s) => refPushOut(w, s.x + s.dx, s.y + s.dy, s.r)), () => ss.forEach((s) => pushOut(w, s.x + s.dx, s.y + s.dy, s.r)));
  pair("isBlocked", ss.length, () => ss.forEach((s) => refIsBlocked(w, s.x + s.dx, s.y + s.dy, s.r)), () => ss.forEach((s) => isBlocked(w, s.x + s.dx, s.y + s.dy, s.r)));
  pair("nearestFree (จากกลางของ)", deep.length, () => deep.forEach((d) => refNearestFree(w, d.x, d.y, d.r)), () => deep.forEach((d) => nearestFree(w, d.x, d.y, d.r)));
  const t0 = performance.now();
  const g = buildCollisionGrid(w);
  const build = performance.now() - t0;
  const counts = g.circleCells.map((c, i) => c.length + g.rectCells[i]!.length);
  console.log(
    `${layout.id}: ของ ${w.circles.length + w.rects.length} ชิ้น · ช่อง ${GRID_CELL}px ${g.cols}×${g.rows} · ชิ้นต่อช่องเฉลี่ย ${(counts.reduce((a, b) => a + b, 0) / counts.length).toFixed(1)} สูงสุด ${Math.max(...counts)} · สร้างตาราง ${build.toFixed(2)} ms`,
  );
  for (const [label, before, after] of rows) console.log(`  ${label}: เดิม ${before.toFixed(2)} µs → ตารางช่อง ${after.toFixed(2)} µs (เร็วขึ้น ${(before / after).toFixed(1)} เท่า)`);
}

test("ความเร็ว collision.ts: โค้ดเดิม (ไล่ทุกชิ้น) เทียบตารางช่อง ผัง v64 และลานเมือง", () => {
  bench(MEADOW_01);
  bench(TOWN_01);
});
