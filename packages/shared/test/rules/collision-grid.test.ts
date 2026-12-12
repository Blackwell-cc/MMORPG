// ตารางช่องใน collision.ts ต้องให้ผลเท่าโค้ดเดิม (ไล่ทุกชิ้น) ทุกบิต · เจ้าของไฟล์: ลูกทีม ก (13 ธ.ค. 2026)
// เทียบกับสำเนาโค้ดเดิมใน collision-reference.ts บนผังจริงทั้งสอง (ทุ่ง v64 และเมืองเต็ม v69 town-01 ซึ่งมีอาคารกล่องใหญ่ถึง 742×204)
// ตัววัดความเร็วอยู่ที่ collision.bench.ts (ไม่อยู่ใน npm test)
import { test } from "node:test";
import assert from "node:assert/strict";
import { MEADOW_01, TOWN_01, type MapLayout } from "../../src/data/maps.ts";
import {
  GRID_CELL,
  buildCollisionGrid,
  compileCollision,
  emptyCollisionWorld,
  isBlocked,
  moveBody,
  nearestFree,
  pushOut,
  type CollisionWorld,
} from "../../src/rules/collision.ts";
import { createRng } from "../../src/rules/random.ts";
import { refIsBlocked, refMoveBody, refNearestFree, refPushOut } from "./collision-reference.ts";

interface Move {
  x: number;
  y: number;
  dx: number;
  dy: number;
  r: number;
}

const RADII = [16, 22];

/** จุดทดสอบ: ครึ่งหนึ่งสุ่มทั่วแมพ อีกครึ่งวางชิดของกีดขวางชิ้นสุ่มแล้วเดินเข้าหา (ไถล ดัน ช่องแคบ) */
function moves(w: CollisionWorld, n: number, seed: number, maxLen = 34): Move[] {
  const rng = createRng(seed);
  const out: Move[] = [];
  while (out.length < n) {
    const r = RADII[Math.floor(rng() * RADII.length)]!;
    if (out.length % 2 === 1) {
      const useCircle = w.rects.length === 0 || (w.circles.length > 0 && rng() < 0.6);
      const c = useCircle ? w.circles[Math.floor(rng() * w.circles.length)]! : null;
      const b = c ? null : w.rects[Math.floor(rng() * w.rects.length)]!;
      const cx = c ? c.x : (b!.x0 + b!.x1) / 2;
      const cy = c ? c.y : (b!.y0 + b!.y1) / 2;
      const a = rng() * 2 * Math.PI;
      const reach = (c ? c.r : Math.max(b!.x1 - b!.x0, b!.y1 - b!.y0) / 2) + r + 6;
      const x = cx + Math.cos(a) * reach;
      const y = cy + Math.sin(a) * reach;
      if (refIsBlocked(w, x, y, r)) continue;
      const len = 4 + rng() * (maxLen - 4);
      out.push({ x, y, dx: ((cx - x) / reach) * len, dy: ((cy - y) / reach) * len, r });
      continue;
    }
    const x = 40 + rng() * (w.width - 80);
    const y = 40 + rng() * (w.height - 80);
    if (refIsBlocked(w, x, y, r)) continue;
    const a = rng() * 2 * Math.PI;
    const len = 4 + rng() * (maxLen - 4);
    out.push({ x, y, dx: Math.cos(a) * len, dy: Math.sin(a) * len, r });
  }
  return out;
}

function sameMove(w: CollisionWorld, m: Move) {
  assert.deepEqual(moveBody(w, m.x, m.y, m.dx, m.dy, m.r), refMoveBody(w, m.x, m.y, m.dx, m.dy, m.r), `moveBody ${JSON.stringify(m)}`);
}
function samePoint(w: CollisionWorld, x: number, y: number, r: number) {
  assert.deepEqual(pushOut(w, x, y, r), refPushOut(w, x, y, r), `pushOut (${x}, ${y}, ${r})`);
  assert.equal(isBlocked(w, x, y, r), refIsBlocked(w, x, y, r), `isBlocked (${x}, ${y}, ${r})`);
}

/** จำนวนตัวอย่างต่อผัง: ตัวเทียบ (โค้ดเดิม) ไล่ทุกชิ้นช้า · รวมทั้งไฟล์ต้องไม่เกิน ~2 วินาที · เมือง v69 (700 ชิ้น) ลดจากชุดลานเมืองเดิม ตรวจครั้งเดียว 20 เท่าของนี้ผ่านแล้ว (บันทึกทีม ก) */
const MAPS: { layout: MapLayout; moves: number; longMoves: number; points: number; nearest: number }[] = [
  { layout: MEADOW_01, moves: 1600, longMoves: 60, points: 3000, nearest: 12 },
  { layout: TOWN_01, moves: 3000, longMoves: 150, points: 6000, nearest: 30 },
];

for (const m of MAPS) {
  const w = compileCollision(m.layout);

  test(`${m.layout.id}: ตารางช่องให้ผลเท่าโค้ดเดิมทุกบิต (moveBody pushOut isBlocked nearestFree · ${w.circles.length + w.rects.length} ชิ้น)`, () => {
    assert.ok(w.grid, "compileCollision สร้างตารางช่อง");
    const stamp0 = w.grid.scratch.stamp;
    for (const s of moves(w, m.moves, 21)) {
      sameMove(w, s);
      samePoint(w, s.x + s.dx, s.y + s.dy, s.r);
    }
    // ก้าวยาว (หลายก้าวย่อย)
    for (const s of moves(w, m.longMoves, 22, 300)) sameMove(w, s);
    // จุดสุ่มทั่วแมพรวมจุดลึกในของ (ดันออกไกล หลุดกรอบค้น ต้องย้อนไปไล่ทุกชิ้น)
    const rng = createRng(5);
    for (let i = 0; i < m.points; i++) samePoint(w, rng() * w.width, rng() * w.height, RADII[i % 2]!);
    // หาที่ว่างใกล้สุดจากกลางของกีดขวาง (ค้นเป็นวงหลายรอบ)
    for (let i = 0; i < m.nearest; i++) {
      const c = w.circles[Math.floor(rng() * w.circles.length)] ?? { x: w.width / 2, y: w.height / 2 };
      const r = RADII[i % 2]!;
      assert.deepEqual(nearestFree(w, c.x, c.y, r), refNearestFree(w, c.x, c.y, r), `nearestFree (${c.x}, ${c.y}, ${r})`);
    }
    assert.ok(w.grid.scratch.stamp > stamp0 + m.moves, "ใช้ตารางช่องค้นจริง (ไม่ได้ตกไปไล่ทุกชิ้นตลอด)");
  });

  test(`${m.layout.id}: ขอบแมพ นอกแมพ เส้นแบ่งช่องพอดี รัศมีหลายขนาด`, () => {
    const rng = createRng(77);
    for (let i = 0; i < 400; i++) {
      // ริมแมพและเลยขอบออกไป
      const x = -200 + rng() * (w.width + 400);
      const y = i % 2 ? (rng() < 0.5 ? -rng() * 200 : w.height + rng() * 200) : rng() * w.height;
      samePoint(w, x, y, 16);
    }
    for (let i = 0; i < 300; i++) {
      // พิกัดตรงเส้นแบ่งช่องพอดีและเฉียดเส้น
      const kx = Math.floor(rng() * (w.width / GRID_CELL + 1)) * GRID_CELL;
      const ky = Math.floor(rng() * (w.height / GRID_CELL + 1)) * GRID_CELL;
      const nudge = [0, 1e-9, -1e-9, 0.5, -0.5][i % 5]!;
      samePoint(w, kx + nudge, rng() * w.height, 22);
      samePoint(w, rng() * w.width, ky + nudge, 22);
      sameMove(w, { x: kx + nudge, y: ky - nudge, dx: 30 - rng() * 60, dy: 30 - rng() * 60, r: 16 });
    }
    // รัศมี 600 ค้นหลายสิบช่อง รายการยาวเกิน 48 ตัว (ทางเรียงแบบ Array.sort)
    for (const r of [0, 1, 8, 40, 90, 200, 600]) for (let i = 0; i < 40; i++) samePoint(w, rng() * w.width, rng() * w.height, r);
  });
}

test("ค่าแปลก (NaN อนันต์ รัศมีติดลบ) ไล่ทุกชิ้นแบบเดิม ผลเท่าโค้ดเดิม", () => {
  const w = compileCollision(MEADOW_01);
  const odd: [number, number, number][] = [
    [Number.NaN, 100, 16],
    [100, Number.NaN, 16],
    [Number.POSITIVE_INFINITY, 2000, 16],
    [3000, Number.NEGATIVE_INFINITY, 22],
    [3000, 2000, Number.NaN],
    [3000, 2000, -5],
    [w.circles[0]!.x, w.circles[0]!.y, -3],
  ];
  for (const [x, y, r] of odd) samePoint(w, x, y, r);
  sameMove(w, { x: 3000, y: 2000, dx: Number.NaN, dy: 4, r: 16 });
});

test("ตัวนับการค้นครบ 2^32 แล้วล้างตัวกันซ้ำ ผลยังเท่าโค้ดเดิม", () => {
  const w = compileCollision(MEADOW_01);
  w.grid!.scratch.stamp = 0xffffffff - 3;
  for (const s of moves(w, 40, 9)) {
    sameMove(w, s);
    samePoint(w, s.x + s.dx, s.y + s.dy, s.r);
  }
  assert.ok(w.grid!.scratch.stamp < 1000, "นับใหม่แล้ว");
});

test("ตารางไม่ตรงรายการของ (คัดลอกโลกแล้วเปลี่ยนรายการ) ไม่ใช้ตารางเก่า · โลกเปล่า/โลกสร้างเองไม่มีตาราง", () => {
  const w = compileCollision(MEADOW_01);
  const fewer: CollisionWorld = { ...w, circles: w.circles.slice(0, 200) };
  assert.equal(fewer.grid, w.grid, "ตารางเก่าติดมากับการคัดลอก");
  for (const s of moves(fewer, 60, 3)) {
    sameMove(fewer, s);
    samePoint(fewer, s.x + s.dx, s.y + s.dy, s.r);
  }
  // สร้างตารางใหม่ให้รายการใหม่ได้
  const rebuilt: CollisionWorld = { ...fewer, grid: buildCollisionGrid(fewer) };
  for (const s of moves(rebuilt, 60, 4)) sameMove(rebuilt, s);
  assert.equal(emptyCollisionWorld(100, 100).grid, undefined);
});

test("ของเล็กหนาแน่น (ค้นได้รายการยาวหลายร้อยชิ้น ดันทีละนิด ลำดับมีผล) ผลเท่าโค้ดเดิม", () => {
  const rng = createRng(13);
  const circles = Array.from({ length: 300 }, () => ({ x: 1000 + rng() * 500, y: 1000 + rng() * 500, r: 0.5 + rng() * 2 }));
  const rects = Array.from({ length: 100 }, () => {
    const x = 1000 + rng() * 500;
    const y = 1000 + rng() * 500;
    return { x0: x, y0: y, x1: x + 1 + rng() * 3, y1: y + 1 + rng() * 3 };
  });
  const base = { width: 3000, height: 3000, circles, rects };
  const w: CollisionWorld = { ...base, grid: buildCollisionGrid(base) };
  for (let i = 0; i < 400; i++) {
    const r = 10 + rng() * 40;
    samePoint(w, 1000 + rng() * 500, 1000 + rng() * 500, r);
    sameMove(w, { x: 1000 + rng() * 500, y: 1000 + rng() * 500, dx: 20 - rng() * 40, dy: 20 - rng() * 40, r });
  }
});
