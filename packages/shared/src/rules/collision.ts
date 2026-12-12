// กติกาการชนกับของประกอบบนแมพ ใช้ตัวเดียวกันทั้งเซิร์ฟเวอร์ (ตัดสินจริง) และเครื่องผู้เล่น (ทายล่วงหน้า)
// เจ้าของไฟล์: หัวหน้า (เพิ่ม 12 ธันวาคม 2026)
//
// ตัวละครและมอนเป็นวงกลมรัศมี bodyRadius · ของประกอบเป็นวงกลมหรือกล่องแนวตรง
// เดินชนแล้วไถลไปตามขอบ (ดันออกตามแนวที่ซ้อนน้อยที่สุด) ผลเหมือนกันทุกเครื่องเพราะลำดับการตรวจตายตัว

import { PROP_DEFS, type MapLayout, type PropDef } from "../data/maps.ts";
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
}

/** โลกที่ไม่มีของกีดขวาง (ทดสอบ หรือแมพที่ยังไม่มีผัง) */
export function emptyCollisionWorld(width: number, height: number): CollisionWorld {
  return { width, height, circles: [], rects: [] };
}

/** แปลงผังแมพเป็นรายการขอบชนในพิกัดโลก · ของที่ไม่รู้จักชนิดจะโยนข้อผิดพลาด ไม่ข้ามเงียบ ๆ */
export function compileCollision(layout: MapLayout, defs: Readonly<Record<string, PropDef>> = PROP_DEFS): CollisionWorld {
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
  return { width: layout.width, height: layout.height, circles, rects };
}

const clampTo = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** วงกลม (x, y, r) ซ้อนกับของกีดขวางชิ้นไหนหรือไม่ (แตะขอบพอดีไม่นับว่าซ้อน) */
export function isBlocked(world: CollisionWorld, x: number, y: number, r: number): boolean {
  for (const c of world.circles) if (Math.hypot(x - c.x, y - c.y) < c.r + r - 1e-6) return true;
  for (const b of world.rects) {
    const px = clampTo(x, b.x0, b.x1);
    const py = clampTo(y, b.y0, b.y1);
    if (Math.hypot(x - px, y - py) < r - 1e-6) return true;
  }
  return false;
}

/**
 * ดันวงกลมออกจากของกีดขวางทุกชิ้น แล้วบีบให้อยู่ในแมพ (ขอบแมพ 0 ถึงกว้าง/สูง เหมือนเดิม)
 * ทำซ้ำหลายรอบเพราะดันออกจากชิ้นหนึ่งอาจไปซ้อนอีกชิ้น
 */
export function pushOut(world: CollisionWorld, x: number, y: number, r: number): Point {
  let px = x;
  let py = y;
  for (let pass = 0; pass < 4; pass++) {
    let moved = false;
    for (const c of world.circles) {
      const dx = px - c.x;
      const dy = py - c.y;
      const d = Math.hypot(dx, dy);
      const need = c.r + r;
      if (d >= need) continue;
      // อยู่ตรงกลางพอดี: ดันไปทางขวาเสมอ เพื่อให้ผลตายตัว
      const nx = d > 1e-9 ? dx / d : 1;
      const ny = d > 1e-9 ? dy / d : 0;
      px = c.x + nx * need;
      py = c.y + ny * need;
      moved = true;
    }
    for (const b of world.rects) {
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
        // จุดกลางอยู่ในกล่อง: ออกทางด้านที่ใกล้ที่สุด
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
    px = clampTo(px, 0, world.width);
    py = clampTo(py, 0, world.height);
    if (!moved) break;
  }
  return { x: px, y: py };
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
