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

/** (v69) ก้าวชนผนังกล่อง: ยืนชิดด้านใดด้านหนึ่งของกล่องสุ่มแล้วเดินเข้าหา (ผนังอาคาร กำแพง แผงตลาด) */
function rectSamples(w: CollisionWorld, n: number, seed: number) {
  const rng = createRng(seed);
  const out: { x: number; y: number; dx: number; dy: number; r: number }[] = [];
  while (out.length < n && w.rects.length > 0) {
    const b = w.rects[Math.floor(rng() * w.rects.length)]!;
    const r = rng() < 0.5 ? 16 : 22;
    const len = 4 + rng() * 30;
    const side = Math.floor(rng() * 4);
    const along = rng();
    const slide = (rng() - 0.5) * len;
    let x: number, y: number, dx: number, dy: number;
    if (side === 0) [x, y, dx, dy] = [b.x0 + along * (b.x1 - b.x0), b.y0 - r - 2, slide, len];
    else if (side === 1) [x, y, dx, dy] = [b.x0 + along * (b.x1 - b.x0), b.y1 + r + 2, slide, -len];
    else if (side === 2) [x, y, dx, dy] = [b.x0 - r - 2, b.y0 + along * (b.y1 - b.y0), len, slide];
    else [x, y, dx, dy] = [b.x1 + r + 2, b.y0 + along * (b.y1 - b.y0), -len, slide];
    if (x < r || y < r || x > w.width - r || y > w.height - r || refIsBlocked(w, x, y, r)) continue;
    out.push({ x, y, dx, dy, r });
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
  // (v69) ของใหญ่: เดินชนผนังกล่อง และหาที่ว่างจากกลางกล่องใหญ่สุด 10 ชิ้น (ต้องค้นออกไปไกลกว่าวงกลม)
  const walls = rectSamples(w, 3000, 34);
  pair("moveBody (ชนผนังกล่อง)", walls.length, () => walls.forEach((s) => refMoveBody(w, s.x, s.y, s.dx, s.dy, s.r)), () => walls.forEach((s) => moveBody(w, s.x, s.y, s.dx, s.dy, s.r)));
  const area = (b: { x0: number; y0: number; x1: number; y1: number }) => (b.x1 - b.x0) * (b.y1 - b.y0);
  const biggest = [...w.rects].sort((a, b) => area(b) - area(a)).slice(0, 10);
  const inside = biggest.map((b) => ({ x: (b.x0 + b.x1) / 2, y: (b.y0 + b.y1) / 2, r: 16 }));
  pair("nearestFree (จากกลางกล่องใหญ่สุด 10 ชิ้น)", inside.length, () => inside.forEach((d) => refNearestFree(w, d.x, d.y, d.r)), () => inside.forEach((d) => nearestFree(w, d.x, d.y, d.r)));
  const t0 = performance.now();
  const g = buildCollisionGrid(w);
  const build = performance.now() - t0;
  const counts = g.circleCells.map((c, i) => c.length + g.rectCells[i]!.length);
  console.log(
    `${layout.id}: ของ ${w.circles.length + w.rects.length} ชิ้น · ช่อง ${GRID_CELL}px ${g.cols}×${g.rows} · ชิ้นต่อช่องเฉลี่ย ${(counts.reduce((a, b) => a + b, 0) / counts.length).toFixed(1)} สูงสุด ${Math.max(...counts)} · สร้างตาราง ${build.toFixed(2)} ms`,
  );
  const cellsOf = (b: { x0: number; y0: number; x1: number; y1: number }) =>
    (Math.floor(b.x1 / GRID_CELL) - Math.floor(b.x0 / GRID_CELL) + 1) * (Math.floor(b.y1 / GRID_CELL) - Math.floor(b.y0 / GRID_CELL) + 1);
  const widest = [...w.rects].sort((a, b) => b.x1 - b.x0 - (a.x1 - a.x0)).slice(0, 3);
  console.log(`  กล่องกว้างสุด: ${widest.map((b) => `${(b.x1 - b.x0).toFixed(0)}×${(b.y1 - b.y0).toFixed(0)} ที่ (${b.x0.toFixed(0)},${b.y0.toFixed(0)}) ลง ${cellsOf(b)} ช่อง`).join(" · ")}`);
  for (const [label, before, after] of rows) console.log(`  ${label}: เดิม ${before.toFixed(2)} µs → ตารางช่อง ${after.toFixed(2)} µs (เร็วขึ้น ${(before / after).toFixed(1)} เท่า)`);
}

test("ความเร็ว collision.ts: โค้ดเดิม (ไล่ทุกชิ้น) เทียบตารางช่อง ทุ่ง v64 และเมืองเต็ม v69 (มีแถวชนผนังกล่องและหาที่ว่างจากกลางอาคาร)", () => {
  bench(MEADOW_01);
  bench(TOWN_01);
});
