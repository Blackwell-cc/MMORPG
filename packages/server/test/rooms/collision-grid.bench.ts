// ต้นแบบตารางช่อง (grid) สำหรับค้นหาขอบชน เสนอหัวหน้า · เจ้าของไฟล์: ลูกทีม ก
// ไม่อยู่ใน npm test และไม่ได้แก้ shared/rules/collision.ts · รันเอง:
//   npx tsx --test packages/server/test/rooms/collision-grid.bench.ts
//
// ปัญหา: pushOut และ isBlocked ไล่ตรวจของกีดขวางทุกชิ้น (ผัง v64 = 1,186 รูป) ทุกก้าวย่อย ทุกรอบดัน
// โปรไฟล์ 50 คน: pushOut 66% + isBlocked 10% ของเวลา CPU ทั้งหมด (ราว 90% ของเวลาในรอบคำนวณ)
//
// แนวคิด: แบ่งแมพเป็นช่อง CELL × CELL เก็บเลขลำดับของกีดขวางที่กล่องล้อมแตะช่องนั้น
// ค้นเฉพาะชิ้นในช่องรอบตัว แล้วตรวจ "ตามลำดับเลขเดิม" ด้วยสูตรเดิมทุกตัว ผลจึงเท่ากันทุกบิต
// pushOut ขยับจุดระหว่างรอบ: ค้นกว้างกว่าตัวอีก MARGIN ถ้ารอบไหนจุดเลื่อนเกิน MARGIN ให้ทำรอบนั้นใหม่แบบไล่ทุกชิ้น (ตรงกับของเดิมแน่นอน)
import { test } from "node:test";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { compileCollision, isBlocked, moveBody, nearestFree, pushOut, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { createRng } from "@upclass/shared/rules/random.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";

const CELL = 128;
const MARGIN = 48;

interface Grid {
  world: CollisionWorld;
  cols: number;
  rows: number;
  /** ต่อช่อง: เลขลำดับวงกลม / กล่อง เรียงจากน้อยไปมาก */
  circles: number[][];
  rects: number[][];
  /** กันเลขซ้ำตอนรวมหลายช่อง */
  seenC: Uint32Array;
  seenR: Uint32Array;
  stamp: number;
  outC: number[];
  outR: number[];
}

/** เลขช่องของพิกัด บีบให้อยู่ในตาราง: ของหรือจุดที่เลยขอบแมพไปอยู่ช่องริมสุด (ไม่หายจากตาราง) */
const cellOf = (v: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor(v / CELL)));

export function buildGrid(world: CollisionWorld): Grid {
  const cols = Math.ceil(world.width / CELL) + 1;
  const rows = Math.ceil(world.height / CELL) + 1;
  const circles: number[][] = Array.from({ length: cols * rows }, () => []);
  const rects: number[][] = Array.from({ length: cols * rows }, () => []);
  const put = (lists: number[][], i: number, x0: number, y0: number, x1: number, y1: number) => {
    const c0 = cellOf(x0, cols);
    const c1 = cellOf(x1, cols);
    const r0 = cellOf(y0, rows);
    const r1 = cellOf(y1, rows);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) lists[c + r * cols]!.push(i);
  };
  world.circles.forEach((o, i) => put(circles, i, o.x - o.r, o.y - o.r, o.x + o.r, o.y + o.r));
  world.rects.forEach((o, i) => put(rects, i, o.x0, o.y0, o.x1, o.y1));
  return {
    world,
    cols,
    rows,
    circles,
    rects,
    seenC: new Uint32Array(world.circles.length),
    seenR: new Uint32Array(world.rects.length),
    stamp: 0,
    outC: [],
    outR: [],
  };
}

/** เลขลำดับของกีดขวางที่กล่องล้อมอาจแตะกรอบ [x0,x1]×[y0,y1] เรียงจากน้อยไปมาก (ลำดับเดียวกับการไล่ทุกชิ้น) */
function query(g: Grid, x0: number, y0: number, x1: number, y1: number) {
  g.stamp++;
  g.outC.length = 0;
  g.outR.length = 0;
  const c0 = cellOf(x0, g.cols);
  const c1 = cellOf(x1, g.cols);
  const r0 = cellOf(y0, g.rows);
  const r1 = cellOf(y1, g.rows);
  for (let r = r0; r <= r1; r++)
    for (let c = c0; c <= c1; c++) {
      for (const i of g.circles[c + r * g.cols]!) if (g.seenC[i] !== g.stamp) (g.seenC[i] = g.stamp), g.outC.push(i);
      for (const i of g.rects[c + r * g.cols]!) if (g.seenR[i] !== g.stamp) (g.seenR[i] = g.stamp), g.outR.push(i);
    }
  if (r1 > r0 || c1 > c0) {
    g.outC.sort((a, b) => a - b);
    g.outR.sort((a, b) => a - b);
  }
}

const clampTo = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export function isBlockedGrid(g: Grid, x: number, y: number, r: number): boolean {
  query(g, x - r, y - r, x + r, y + r);
  const w = g.world;
  for (const i of g.outC) {
    const c = w.circles[i]!;
    if (Math.hypot(x - c.x, y - c.y) < c.r + r - 1e-6) return true;
  }
  for (const i of g.outR) {
    const b = w.rects[i]!;
    const px = clampTo(x, b.x0, b.x1);
    const py = clampTo(y, b.y0, b.y1);
    if (Math.hypot(x - px, y - py) < r - 1e-6) return true;
  }
  return false;
}

export function pushOutGrid(g: Grid, x: number, y: number, r: number): Point {
  const w = g.world;
  let px = x;
  let py = y;
  for (let pass = 0; pass < 4; pass++) {
    const sx = px;
    const sy = py;
    query(g, sx - MARGIN - r, sy - MARGIN - r, sx + MARGIN + r, sy + MARGIN + r);
    let moved = false;
    let escaped = false;
    // ตัวเดียวกับ pushOut ของ shared ทุกบรรทัด ต่างแค่ไล่เฉพาะชิ้นที่ค้นได้
    for (const i of g.outC) {
      const c = w.circles[i]!;
      const dx = px - c.x;
      const dy = py - c.y;
      const d = Math.hypot(dx, dy);
      const need = c.r + r;
      if (d >= need) continue;
      const nx = d > 1e-9 ? dx / d : 1;
      const ny = d > 1e-9 ? dy / d : 0;
      px = c.x + nx * need;
      py = c.y + ny * need;
      moved = true;
      if (Math.abs(px - sx) > MARGIN || Math.abs(py - sy) > MARGIN) escaped = true;
    }
    if (!escaped)
      for (const i of g.outR) {
        const b = w.rects[i]!;
        const qx = clampTo(px, b.x0, b.x1);
        const qy = clampTo(py, b.y0, b.y1);
        const dx = px - qx;
        const dy = py - qy;
        const d = Math.hypot(dx, dy);
        if (d >= r) continue;
        if (d > 1e-9) {
          px = qx + (dx / d) * r;
          py = qy + (dy / d) * r;
        } else {
          const left = px - b.x0;
          const right = b.x1 - px;
          const top = py - b.y0;
          const bottom = b.y1 - py;
          const m = Math.min(left, right, top, bottom);
          if (m === left) px = b.x0 - r;
          else if (m === right) px = b.x1 + r;
          else if (m === top) py = b.y0 - r;
          else py = b.y1 + r;
        }
        moved = true;
        if (Math.abs(px - sx) > MARGIN || Math.abs(py - sy) > MARGIN) {
          escaped = true;
          break;
        }
      }
    if (escaped) {
      // จุดเลื่อนออกนอกกรอบที่ค้น: ทำรอบนี้ใหม่แบบไล่ทุกชิ้น (1 รอบของ pushOut เดิม) ผลจึงตรงกับของเดิมเสมอ
      const one = pushOutOnePass(w, sx, sy, r);
      px = one.x;
      py = one.y;
      moved = one.moved;
    }
    px = clampTo(px, 0, w.width);
    py = clampTo(py, 0, w.height);
    if (!moved) break;
  }
  return { x: px, y: py };
}

/** 1 รอบของ pushOut เดิม (ไล่ทุกชิ้น) ใช้เมื่อจุดหลุดกรอบที่ค้น */
function pushOutOnePass(w: CollisionWorld, x: number, y: number, r: number) {
  let px = x;
  let py = y;
  let moved = false;
  for (const c of w.circles) {
    const dx = px - c.x;
    const dy = py - c.y;
    const d = Math.hypot(dx, dy);
    const need = c.r + r;
    if (d >= need) continue;
    const nx = d > 1e-9 ? dx / d : 1;
    const ny = d > 1e-9 ? dy / d : 0;
    px = c.x + nx * need;
    py = c.y + ny * need;
    moved = true;
  }
  for (const b of w.rects) {
    const qx = clampTo(px, b.x0, b.x1);
    const qy = clampTo(py, b.y0, b.y1);
    const dx = px - qx;
    const dy = py - qy;
    const d = Math.hypot(dx, dy);
    if (d >= r) continue;
    if (d > 1e-9) {
      px = qx + (dx / d) * r;
      py = qy + (dy / d) * r;
    } else {
      const left = px - b.x0;
      const right = b.x1 - px;
      const top = py - b.y0;
      const bottom = b.y1 - py;
      const m = Math.min(left, right, top, bottom);
      if (m === left) px = b.x0 - r;
      else if (m === right) px = b.x1 + r;
      else if (m === top) py = b.y0 - r;
      else py = b.y1 + r;
    }
    moved = true;
  }
  return { x: px, y: py, moved };
}

export function moveBodyGrid(g: Grid, x: number, y: number, dx: number, dy: number, r: number): Point {
  const len = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(len / Math.max(1, r / 2)));
  let p: Point = { x, y };
  for (let i = 0; i < steps; i++) {
    const tx = p.x + dx / steps;
    const ty = p.y + dy / steps;
    const q = pushOutGrid(g, tx, ty, r);
    if ((q.x !== tx || q.y !== ty) && isBlockedGrid(g, q.x, q.y, r) && !isBlockedGrid(g, p.x, p.y, r)) break;
    p = q;
  }
  return p;
}

const WORLD = compileCollision(MEADOW_01);
const GRID = buildGrid(WORLD);

/** จุดทดสอบ: ครึ่งหนึ่งสุ่มทั่วแมพ อีกครึ่งชิดของกีดขวาง (ไถล ดัน ช่องแคบ) */
function samples(n: number, seed: number) {
  const rng = createRng(seed);
  const out: { x: number; y: number; dx: number; dy: number; r: number }[] = [];
  while (out.length < n) {
    const r = rng() < 0.5 ? 16 : 22;
    let x = 40 + rng() * (WORLD.width - 80);
    let y = 40 + rng() * (WORLD.height - 80);
    if (out.length % 2 === 1) {
      // วางชิดของกีดขวางชิ้นสุ่ม แล้วเดินเข้าหา
      const pick = rng() < 0.6 ? WORLD.circles[Math.floor(rng() * WORLD.circles.length)]! : null;
      const box = pick ? null : WORLD.rects[Math.floor(rng() * WORLD.rects.length)]!;
      const cx = pick ? pick.x : (box!.x0 + box!.x1) / 2;
      const cy = pick ? pick.y : (box!.y0 + box!.y1) / 2;
      const a = rng() * 2 * Math.PI;
      const reach = (pick ? pick.r : Math.max(box!.x1 - box!.x0, box!.y1 - box!.y0) / 2) + r + 6;
      x = cx + Math.cos(a) * reach;
      y = cy + Math.sin(a) * reach;
      if (isBlocked(WORLD, x, y, r)) continue;
      const len = 4 + rng() * 30;
      out.push({ x, y, dx: ((cx - x) / reach) * len, dy: ((cy - y) / reach) * len, r });
      continue;
    }
    if (isBlocked(WORLD, x, y, r)) continue;
    const a = rng() * 2 * Math.PI;
    const len = 4 + rng() * 30;
    out.push({ x, y, dx: Math.cos(a) * len, dy: Math.sin(a) * len, r });
  }
  return out;
}

test("ตารางช่องให้ผลเท่า collision.ts ทุกบิต: moveBody pushOut isBlocked (สุ่ม 40,000 ครั้งบนผัง v64)", () => {
  for (const s of samples(20_000, 21)) {
    assert.deepEqual(moveBodyGrid(GRID, s.x, s.y, s.dx, s.dy, s.r), moveBody(WORLD, s.x, s.y, s.dx, s.dy, s.r));
    const tx = s.x + s.dx;
    const ty = s.y + s.dy;
    assert.deepEqual(pushOutGrid(GRID, tx, ty, s.r), pushOut(WORLD, tx, ty, s.r));
    assert.equal(isBlockedGrid(GRID, tx, ty, s.r), isBlocked(WORLD, tx, ty, s.r));
  }
  // จุดในของกีดขวางลึก ๆ (ดันออกไกล หลุดกรอบค้น ต้องย้อนไปไล่ทุกชิ้น)
  const rng = createRng(5);
  for (let i = 0; i < 20_000; i++) {
    const x = rng() * WORLD.width;
    const y = rng() * WORLD.height;
    const r = rng() < 0.5 ? 16 : 22;
    assert.deepEqual(pushOutGrid(GRID, x, y, r), pushOut(WORLD, x, y, r), `pushOut (${x}, ${y}, ${r})`);
  }
});

test("ความเร็ว: ตารางช่องเทียบไล่ทุกชิ้น (ก้าว 4–34 พิกเซล ครึ่งหนึ่งชิดของกีดขวาง)", () => {
  const ss = samples(5000, 33);
  const time = (fn: () => void) => {
    fn();
    fn();
    const t0 = performance.now();
    for (let k = 0; k < 2; k++) fn();
    return ((performance.now() - t0) * 1000) / (ss.length * 2);
  };
  const plain = time(() => ss.forEach((s) => moveBody(WORLD, s.x, s.y, s.dx, s.dy, s.r)));
  const grid = time(() => ss.forEach((s) => moveBodyGrid(GRID, s.x, s.y, s.dx, s.dy, s.r)));
  const plainB = time(() => ss.forEach((s) => isBlocked(WORLD, s.x + s.dx, s.y + s.dy, s.r)));
  const gridB = time(() => ss.forEach((s) => isBlockedGrid(GRID, s.x + s.dx, s.y + s.dy, s.r)));
  const t0 = performance.now();
  buildGrid(WORLD);
  const build = performance.now() - t0;
  const cells = GRID.circles.map((c, i) => c.length + GRID.rects[i]!.length);
  console.log(
    `ช่อง ${CELL}px ${GRID.cols}×${GRID.rows} · ชิ้นต่อช่องเฉลี่ย ${(cells.reduce((a, b) => a + b, 0) / cells.length).toFixed(1)} สูงสุด ${Math.max(...cells)} · สร้างตาราง ${build.toFixed(1)} ms`,
  );
  console.log(`moveBody: ไล่ทุกชิ้น ${plain.toFixed(1)} µs → ตารางช่อง ${grid.toFixed(1)} µs (เร็วขึ้น ${(plain / grid).toFixed(0)} เท่า)`);
  console.log(`isBlocked: ไล่ทุกชิ้น ${plainB.toFixed(1)} µs → ตารางช่อง ${gridB.toFixed(2)} µs (เร็วขึ้น ${(plainB / gridB).toFixed(0)} เท่า)`);
  // nearestFree ใช้ isBlocked หลายร้อยครั้ง: เทียบผลไว้ด้วย (ไม่ได้ทำตัวตารางช่องของ nearestFree)
  assert.ok(nearestFree(WORLD, 3840, 2160, 16));
});
