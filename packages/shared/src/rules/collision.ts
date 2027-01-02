// กติกาการชนกับของประกอบบนแมพ ใช้ตัวเดียวกันทั้งเซิร์ฟเวอร์ (ตัดสินจริง) และเครื่องผู้เล่น (ทายล่วงหน้า)
// เจ้าของไฟล์: หัวหน้า (เพิ่ม 12 ธันวาคม 2026)
//
// ตัวละครและมอนเป็นวงกลมรัศมี bodyRadius · ของประกอบเป็นวงกลมหรือกล่องแนวตรง
// เดินชนแล้วไถลไปตามขอบ (ดันออกตามแนวที่ซ้อนน้อยที่สุด) ผลเหมือนกันทุกเครื่องเพราะลำดับการตรวจตายตัว
// ใช้ได้ทั้ง Node และเบราว์เซอร์ (ไม่ใช้ API ของ Node) · โลกจาก compileCollision มีตารางช่องช่วยค้น ผลเท่าการไล่ทุกชิ้น

import { propDefsOf, type MapLayout, type PropDef } from "../data/maps.ts";
import type { Point } from "./geometry.ts";

export interface CircleObstacle {
  x: number;
  y: number;
  r: number;
}

/** กล่องแนวตรง เก็บเป็นขอบซ้าย บน ขวา ล่าง */
export interface RectObstacle {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface CollisionWorld {
  width: number;
  height: number;
  circles: readonly CircleObstacle[];
  rects: readonly RectObstacle[];
  /**
   * ตารางช่องสำหรับค้นของกีดขวางรอบตัวแบบเร็ว compileCollision สร้างให้ · ไม่มีก็ไล่ทุกชิ้นแบบเดิม ผลเท่ากันทุกบิต
   * ตารางผูกกับรายการ circles/rects ที่ใช้สร้าง ถ้าเปลี่ยนรายการ ต้องสร้างใหม่ด้วย buildCollisionGrid ไม่งั้นจะไล่ทุกชิ้น
   */
  readonly grid?: CollisionGrid;
}

/** โลกที่ไม่มีของกีดขวาง (ทดสอบ หรือแมพที่ยังไม่มีผัง) */
export function emptyCollisionWorld(width: number, height: number): CollisionWorld {
  return { width, height, circles: [], rects: [] };
}

/** แปลงผังแมพเป็นรายการขอบชนในพิกัดโลก · ของที่ไม่รู้จักชนิดจะโยนข้อผิดพลาด ไม่ข้ามเงียบ ๆ */
export function compileCollision(layout: MapLayout, defs: Readonly<Record<string, PropDef>> = propDefsOf(layout)): CollisionWorld {
  const circles: CircleObstacle[] = [];
  const rects: RectObstacle[] = [];
  for (const p of layout.props) {
    const def = defs[p.id];
    if (!def) throw new Error(`ผังแมพ ${layout.id}: ไม่รู้จักของประกอบ "${p.id}"`);
    const sx = p.flip ? -1 : 1;
    for (const c of def.colliders) {
      if (c.shape === "circle") circles.push({ x: p.x + c.dx * sx, y: p.y + c.dy, r: c.r });
      else {
        const cx = p.x + c.dx * sx;
        const cy = p.y + c.dy;
        rects.push({ x0: cx - c.w / 2, y0: cy - c.h / 2, x1: cx + c.w / 2, y1: cy + c.h / 2 });
      }
    }
  }
  const world = { width: layout.width, height: layout.height, circles, rects };
  return { ...world, grid: buildCollisionGrid(world) };
}

const clampTo = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// ---------------------------------------------------------------------------------------------
// ตารางช่อง (ลูกทีม ก · 13 ธ.ค. 2026 หัวหน้าอนุญาตให้แก้เฉพาะเรื่องนี้)
// แบ่งแมพเป็นช่อง GRID_CELL × GRID_CELL เก็บเลขลำดับของกีดขวางที่กล่องล้อมแตะช่องนั้น
// ค้นเฉพาะชิ้นรอบตัว แล้วตรวจ "ตามลำดับเลขเดิม" ด้วยสูตรเดิม ผลจึงเท่ากับการไล่ทุกชิ้นทุกบิต
// (เทสต์ shared/test/rules/collision-grid.test.ts เทียบกับสำเนาโค้ดเดิมทั้งผัง v64 และ town-01)
// ---------------------------------------------------------------------------------------------

/** ขนาดช่องของตาราง (พิกเซลโลก) */
export const GRID_CELL = 128;
/** pushOut ค้นกว้างกว่าตัวอีกเท่านี้ ถ้าในรอบดันเดียวจุดเลื่อนเกินนี้ ทำรอบนั้นใหม่แบบไล่ทุกชิ้น */
const GRID_MARGIN = 48;
/** เผื่อกรอบค้นอีก 1 พิกเซล กันปัดเศษทศนิยมตรงขอบช่อง */
const GRID_SLACK = 1;

export interface CollisionGrid {
  /** รายการที่ใช้สร้างตาราง: ถ้าโลกถือรายการอื่น (คัดลอกแล้วเปลี่ยน) จะไม่ใช้ตารางนี้ */
  readonly circles: readonly CircleObstacle[];
  readonly rects: readonly RectObstacle[];
  readonly cols: number;
  readonly rows: number;
  /** ต่อช่อง (ช่อง = col + row × cols): เลขลำดับวงกลม / กล่อง เรียงจากน้อยไปมาก */
  readonly circleCells: readonly (readonly number[])[];
  readonly rectCells: readonly (readonly number[])[];
  /** ที่ทำงานชั่วคราวของการค้น ไม่ใช่ข้อมูลแมพ (JavaScript ทำงานทีละงาน ใช้ร่วมกันได้) */
  readonly scratch: GridScratch;
}

export interface GridScratch {
  /** เลขรอบการค้น ใช้กันเลขซ้ำตอนรวมหลายช่อง · ครบ 2^32 − 1 แล้วล้างแล้วนับใหม่ */
  stamp: number;
  readonly seenC: Uint32Array;
  readonly seenR: Uint32Array;
  readonly outC: number[];
  readonly outR: number[];
}

/** เลขช่องของพิกัด บีบให้อยู่ในตาราง: ของหรือจุดที่เลยขอบแมพไปอยู่ช่องริมสุด (ไม่หายจากตาราง) */
const cellOf = (v: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor(v / GRID_CELL)));

/** สร้างตารางช่องของโลกนี้ (compileCollision เรียกให้แล้ว) */
export function buildCollisionGrid(world: Pick<CollisionWorld, "width" | "height" | "circles" | "rects">): CollisionGrid {
  const cols = Math.ceil(world.width / GRID_CELL) + 1;
  const rows = Math.ceil(world.height / GRID_CELL) + 1;
  const circleCells: number[][] = Array.from({ length: cols * rows }, () => []);
  const rectCells: number[][] = Array.from({ length: cols * rows }, () => []);
  const put = (cells: number[][], i: number, x0: number, y0: number, x1: number, y1: number) => {
    const c0 = cellOf(x0, cols);
    const c1 = cellOf(x1, cols);
    const r0 = cellOf(y0, rows);
    const r1 = cellOf(y1, rows);
    for (let row = r0; row <= r1; row++) for (let col = c0; col <= c1; col++) cells[col + row * cols]!.push(i);
  };
  world.circles.forEach((o, i) => put(circleCells, i, o.x - o.r, o.y - o.r, o.x + o.r, o.y + o.r));
  world.rects.forEach((o, i) => put(rectCells, i, o.x0, o.y0, o.x1, o.y1));
  return {
    circles: world.circles,
    rects: world.rects,
    cols,
    rows,
    circleCells,
    rectCells,
    scratch: { stamp: 0, seenC: new Uint32Array(world.circles.length), seenR: new Uint32Array(world.rects.length), outC: [], outR: [] },
  };
}

/** ตารางที่ใช้ได้กับโลกนี้และจุดนี้ · ไม่มีตาราง ตารางไม่ตรงรายการ หรือค่าแปลก (NaN, อนันต์, รัศมีติดลบ) ไล่ทุกชิ้นแบบเดิม */
function gridFor(world: CollisionWorld, x: number, y: number, r: number): CollisionGrid | undefined {
  const g = world.grid;
  if (!g || g.circles !== world.circles || g.rects !== world.rects) return undefined;
  return Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(r) && r >= 0 ? g : undefined;
}

/** เลขลำดับของกีดขวางที่อาจแตะกรอบ [x0,x1]×[y0,y1] ใส่ใน scratch.outC/outR เรียงจากน้อยไปมาก (ลำดับเดียวกับการไล่ทุกชิ้น) */
function query(g: CollisionGrid, x0: number, y0: number, x1: number, y1: number): GridScratch {
  const s = g.scratch;
  if (s.stamp >= 0xffffffff) {
    s.seenC.fill(0);
    s.seenR.fill(0);
    s.stamp = 0;
  }
  const stamp = ++s.stamp;
  s.outC.length = 0;
  s.outR.length = 0;
  const c0 = cellOf(x0, g.cols);
  const c1 = cellOf(x1, g.cols);
  const r0 = cellOf(y0, g.rows);
  const r1 = cellOf(y1, g.rows);
  for (let row = r0; row <= r1; row++)
    for (let col = c0; col <= c1; col++) {
      const k = col + row * g.cols;
      for (const i of g.circleCells[k]!)
        if (s.seenC[i] !== stamp) {
          s.seenC[i] = stamp;
          s.outC.push(i);
        }
      for (const i of g.rectCells[k]!)
        if (s.seenR[i] !== stamp) {
          s.seenR[i] = stamp;
          s.outR.push(i);
        }
    }
  // ช่องเดียวเรียงอยู่แล้ว (ใส่ตามลำดับเลขตอนสร้าง) · หลายช่องต้องเรียงใหม่ให้ตรงลำดับเดิม
  if (r1 > r0 || c1 > c0) {
    sortIndices(s.outC);
    sortIndices(s.outR);
  }
  return s;
}

/** เรียงเลขจากน้อยไปมาก · รายการสั้นและเกือบเรียงอยู่แล้ว (ต่อจากหลายช่องที่เรียงแล้ว) ใช้แทรกทีละตัว เร็วกว่า Array.sort */
function sortIndices(a: number[]): void {
  if (a.length > 48) {
    a.sort((p, q) => p - q);
    return;
  }
  for (let i = 1; i < a.length; i++) {
    const v = a[i]!;
    let j = i - 1;
    while (j >= 0 && a[j]! > v) {
      a[j + 1] = a[j]!;
      j--;
    }
    a[j + 1] = v;
  }
}

/** วงกลม (x, y, r) ซ้อนวงกลมกีดขวาง c (แตะขอบพอดีไม่นับ) */
const hitsCircle = (c: CircleObstacle, x: number, y: number, r: number) => Math.hypot(x - c.x, y - c.y) < c.r + r - 1e-6;
/** วงกลม (x, y, r) ซ้อนกล่อง b (แตะขอบพอดีไม่นับ) */
function hitsRect(b: RectObstacle, x: number, y: number, r: number): boolean {
  const px = clampTo(x, b.x0, b.x1);
  const py = clampTo(y, b.y0, b.y1);
  return Math.hypot(x - px, y - py) < r - 1e-6;
}

/**
 * (G18.171 แชมป์ ทีม E 2 ม.ค. 2027) มีชิ้นไหนซ้อนวงกลมนี้ลึกเกิน slack ไหม · ดูทีละช่องแล้วหยุดที่ชิ้นแรก
 * ไม่ต้องรวมรายการและไม่ต้องเรียงลำดับเพราะถามแค่ "มีหรือไม่มี" · ชิ้นที่ไกลชัดเจนตัดด้วยระยะยกกำลังสองก่อน
 * (เผื่อ 1 พิกเซล) ชิ้นที่เหลือตัดสินด้วยสูตรเดิมตรงตัว คำตอบจึงเท่ากับการไล่ทุกชิ้นเสมอ
 */
function touching(world: CollisionWorld, g: CollisionGrid, x: number, y: number, r: number, slack: number): boolean {
  const e = r + GRID_SLACK;
  const c0 = cellOf(x - e, g.cols);
  const c1 = cellOf(x + e, g.cols);
  const r0 = cellOf(y - e, g.rows);
  const r1 = cellOf(y + e, g.rows);
  for (let row = r0; row <= r1; row++)
    for (let col = c0; col <= c1; col++) {
      const k = col + row * g.cols;
      const circles = g.circleCells[k]!;
      for (let n = 0; n < circles.length; n++) {
        const c = world.circles[circles[n]!]!;
        const dx = x - c.x;
        const dy = y - c.y;
        const need = c.r + r;
        if (dx * dx + dy * dy > (need + 1) * (need + 1)) continue;
        if (Math.hypot(dx, dy) < need - slack) return true;
      }
      const rects = g.rectCells[k]!;
      for (let n = 0; n < rects.length; n++) {
        const b = world.rects[rects[n]!]!;
        if (x < b.x0 - e || x > b.x1 + e || y < b.y0 - e || y > b.y1 + e) continue;
        if (Math.hypot(x - clampTo(x, b.x0, b.x1), y - clampTo(y, b.y0, b.y1)) < r - slack) return true;
      }
    }
  return false;
}

/** วงกลม (x, y, r) ซ้อนกับของกีดขวางชิ้นไหนหรือไม่ (แตะขอบพอดีไม่นับว่าซ้อน) */
export function isBlocked(world: CollisionWorld, x: number, y: number, r: number): boolean {
  const g = gridFor(world, x, y, r);
  if (!g) {
    for (const c of world.circles) if (hitsCircle(c, x, y, r)) return true;
    for (const b of world.rects) if (hitsRect(b, x, y, r)) return true;
    return false;
  }
  return touching(world, g, x, y, r, 1e-6);
}

/** จุดที่กำลังดัน (แก้ค่าในที่) */
interface Cursor {
  x: number;
  y: number;
}

/** ดันจุดออกจากวงกลม c ถ้าซ้อน คืน true ถ้าขยับ */
function pushFromCircle(p: Cursor, c: CircleObstacle, r: number): boolean {
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  const d = Math.hypot(dx, dy);
  const need = c.r + r;
  if (d >= need) return false;
  // อยู่ตรงกลางพอดี: ดันไปทางขวาเสมอ เพื่อให้ผลตายตัว
  const nx = d > 1e-9 ? dx / d : 1;
  const ny = d > 1e-9 ? dy / d : 0;
  p.x = c.x + nx * need;
  p.y = c.y + ny * need;
  return true;
}

/** ดันจุดออกจากกล่อง b ถ้าซ้อน คืน true ถ้าขยับ */
function pushFromRect(p: Cursor, b: RectObstacle, r: number): boolean {
  const qx = clampTo(p.x, b.x0, b.x1);
  const qy = clampTo(p.y, b.y0, b.y1);
  const dx = p.x - qx;
  const dy = p.y - qy;
  const d = Math.hypot(dx, dy);
  if (d >= r) return false;
  if (d > 1e-9) {
    p.x = qx + (dx / d) * r;
    p.y = qy + (dy / d) * r;
  } else {
    // จุดกลางอยู่ในกล่อง: ออกทางด้านที่ใกล้ที่สุด
    const left = p.x - b.x0;
    const right = b.x1 - p.x;
    const top = p.y - b.y0;
    const bottom = b.y1 - p.y;
    const m = Math.min(left, right, top, bottom);
    if (m === left) p.x = b.x0 - r;
    else if (m === right) p.x = b.x1 + r;
    else if (m === top) p.y = b.y0 - r;
    else p.y = b.y1 + r;
  }
  return true;
}

/** ดัน 1 รอบแบบไล่ทุกชิ้น (วงกลมทั้งหมดก่อน แล้วกล่อง) */
function passAll(world: CollisionWorld, p: Cursor, r: number): boolean {
  let moved = false;
  for (const c of world.circles) if (pushFromCircle(p, c, r)) moved = true;
  for (const b of world.rects) if (pushFromRect(p, b, r)) moved = true;
  return moved;
}

/**
 * ดัน 1 รอบด้วยตาราง: ชิ้นที่ไม่อยู่ในกรอบค้นแตะจุดไม่ได้ ตราบใดที่จุดเลื่อนไม่เกิน GRID_MARGIN จากจุดเริ่มรอบ
 * ถ้าเลื่อนเกิน ย้อนไปทำรอบนี้ใหม่แบบไล่ทุกชิ้น ผลจึงเท่ากับ passAll เสมอ
 */
function passGrid(world: CollisionWorld, g: CollisionGrid, p: Cursor, r: number): boolean {
  const sx = p.x;
  const sy = p.y;
  // (G18.171) ที่โล่ง (ก้าวเดินส่วนใหญ่): ไม่ซ้อนชิ้นไหนเลยก็ไม่มีชิ้นไหนดัน รอบนี้ไม่ขยับ
  if (!touching(world, g, sx, sy, r, 0)) return false;
  const e = r + GRID_MARGIN + GRID_SLACK;
  const s = query(g, sx - e, sy - e, sx + e, sy + e);
  const escaped = () => Math.abs(p.x - sx) > GRID_MARGIN || Math.abs(p.y - sy) > GRID_MARGIN;
  let moved = false;
  let redo = false;
  for (const i of s.outC)
    if (pushFromCircle(p, world.circles[i]!, r)) {
      moved = true;
      if (escaped()) {
        redo = true;
        break;
      }
    }
  if (!redo)
    for (const i of s.outR)
      if (pushFromRect(p, world.rects[i]!, r)) {
        moved = true;
        if (escaped()) {
          redo = true;
          break;
        }
      }
  if (!redo) return moved;
  p.x = sx;
  p.y = sy;
  return passAll(world, p, r);
}

/**
 * ดันวงกลมออกจากของกีดขวางทุกชิ้น แล้วบีบให้อยู่ในแมพ (ขอบแมพ 0 ถึงกว้าง/สูง เหมือนเดิม)
 * ทำซ้ำหลายรอบเพราะดันออกจากชิ้นหนึ่งอาจไปซ้อนอีกชิ้น
 */
export function pushOut(world: CollisionWorld, x: number, y: number, r: number): Point {
  const g = gridFor(world, x, y, r);
  const p: Cursor = { x, y };
  for (let pass = 0; pass < 4; pass++) {
    const moved = g ? passGrid(world, g, p, r) : passAll(world, p, r);
    p.x = clampTo(p.x, 0, world.width);
    p.y = clampTo(p.y, 0, world.height);
    if (!moved) break;
  }
  return p;
}

/**
 * เดินจาก (x, y) ไป (dx, dy) แบบไม่ทะลุของกีดขวาง ชนแล้วไถลไปตามขอบ
 * ก้าวยาวจะแบ่งเป็นก้าวย่อยไม่เกินครึ่งรัศมี เพื่อไม่ให้เฟรมกระตุกแล้วทะลุของบาง ๆ
 *
 * ไม่ยอมจบในของกีดขวาง (ลูกทีม ก พบ 12 ธ.ค. 2026): ช่องที่แคบกว่าตัว เช่นป้ายทาง r21 กับดอกไม้ r9 ห่างกัน 70.7
 * แต่ตัวรัศมี 22 ต้องการ 74 pushOut 4 รอบจะดันสลับไปมาแล้วจบโดยยังซ้อน 0.3–1 พิกเซล
 * ก้าวย่อยไหนดันออกไม่หมด ให้หยุดที่ก้าวก่อนหน้า (ในที่โล่งผลเท่าเดิมทุกประการ)
 * ถ้าจุดเริ่มซ้อนอยู่แล้ว ยอมรับผลที่ดันออก เพื่อให้หลุดออกมาได้
 */
export function moveBody(world: CollisionWorld, x: number, y: number, dx: number, dy: number, r: number): Point {
  const len = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(len / Math.max(1, r / 2)));
  let p: Point = { x, y };
  for (let i = 0; i < steps; i++) {
    const tx = p.x + dx / steps;
    const ty = p.y + dy / steps;
    const q = pushOut(world, tx, ty, r);
    if ((q.x !== tx || q.y !== ty) && isBlocked(world, q.x, q.y, r) && !isBlocked(world, p.x, p.y, r)) break;
    p = q;
  }
  return p;
}

/**
 * หาจุดว่างที่ใกล้ (x, y) ที่สุดสำหรับวงกลมรัศมี r ใช้วางจุดเกิดผู้เล่นและมอน
 * ค้นเป็นวงรอบออกไปทีละ step แบบตายตัว ไม่สุ่ม ถ้าไม่เจอเลยคืนจุดที่ดันออกแล้ว
 */
export function nearestFree(world: CollisionWorld, x: number, y: number, r: number, step = 16, maxRadius = 640): Point {
  const inside = (px: number, py: number) => px >= r && py >= r && px <= world.width - r && py <= world.height - r;
  if (inside(x, y) && !isBlocked(world, x, y, r)) return { x, y };
  for (let ring = step; ring <= maxRadius; ring += step) {
    const n = Math.max(8, Math.round((2 * Math.PI * ring) / step));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 2 * Math.PI;
      const px = x + Math.cos(a) * ring;
      const py = y + Math.sin(a) * ring;
      if (inside(px, py) && !isBlocked(world, px, py, r)) return { x: px, y: py };
    }
  }
  return pushOut(world, x, y, r);
}
