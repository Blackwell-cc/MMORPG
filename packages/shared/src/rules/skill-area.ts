// (G5.13–G5.16 แชมป์ 15 ธ.ค. 2026) รูปพื้นที่และการเคลื่อนของสกิล Warrior รอบทดสอบ · ใช้ร่วมเซิร์ฟเวอร์และภาพ
// เซิร์ฟเวอร์ตัดสินจริง ฝั่งภาพใช้ฟังก์ชันเดียวกันวาดให้ตรง · ค่าทดลอง ยังไม่อนุมัติ
import type { AreaShape } from "../protocol.ts";
import type { MoveDef } from "../data/moves.ts";
import { isBlocked, moveBody, type CollisionWorld } from "./collision.ts";
import type { Point } from "./geometry.ts";

/** ก้าวตรวจแนวสายตาและทางพุ่ง (พิกเซล) */
export const SIGHT_STEP = 4;

/**
 * แนวตรงจาก a ถึง b ไม่ผ่านของกีดขวาง (ตรวจทุก SIGHT_STEP พิกเซลด้วยจุดเล็ก ไม่นับปลายทั้งสองข้าง)
 * ใช้กันสกิลโดนมอนหลังกำแพง ต้นไม้ หิน หรือน้ำ ตามขอบชนของแมพ
 */
export function lineOfSight(world: CollisionWorld, a: Point, b: Point): boolean {
  const d = Math.hypot(b.x - a.x, b.y - a.y);
  if (d <= SIGHT_STEP) return true;
  const n = Math.ceil(d / SIGHT_STEP);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (isBlocked(world, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 1)) return false;
  }
  return true;
}

/** พื้นที่ของท่าที่ตำแหน่งผู้ทำท่าและทิศ angle · corridor และ self ไม่มี (คืน undefined) */
export function skillArea(move: MoveDef, at: Point, angle: number): AreaShape | undefined {
  switch (move.targeting) {
    case "ellipse":
      return { shape: "ellipse", x: at.x, y: at.y, radius: move.radius ?? 0, yScale: move.yScale ?? 1 };
    case "disk": {
      const off = move.offset ?? 0;
      return { shape: "circle", x: at.x + Math.cos(angle) * off, y: at.y + Math.sin(angle) * off, radius: move.radius ?? 0 };
    }
    case "circle":
      return { shape: "circle", x: at.x, y: at.y, radius: move.radius ?? 0 };
    default:
      return undefined;
  }
}

const easeOut = (u: number) => 1 - (1 - u) ** 3;
const clamp01 = (u: number) => Math.min(1, Math.max(0, u));

/** แทงเปิดทาง: สัดส่วนระยะพุ่งที่เวลา t (0–1 ของช่วง travel) ตาม V100 motion.mjs advance: u × 0.68 + 0.32 × easeOut(u) */
export function thrustProgress(u: number): number {
  const k = clamp01(u);
  return k * 0.68 + 0.32 * easeOut(k);
}

/**
 * แทงเปิดทาง: พุ่งได้ไกลเท่าไรก่อนชน (V100 travelLimit) ก้าวละ SIGHT_STEP ตามเส้นกลาง
 * หยุดที่ก้าวแรกที่ตัวไปไม่ถึงตำแหน่งที่ตั้งใจ (ชนแล้วไม่ไถลอ้อม) · คืนระยะ 0–length
 */
export function thrustTravelLimit(world: CollisionWorld, from: Point, angle: number, length: number, bodyRadius: number): number {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  for (let d = 0; d < length; d += SIGHT_STEP) {
    const step = Math.min(SIGHT_STEP, length - d);
    const x = from.x + dx * d;
    const y = from.y + dy * d;
    const next = moveBody(world, x, y, dx * step, dy * step, bodyRadius);
    if (Math.hypot(next.x - x - dx * step, next.y - y - dy * step) > 0.001) return d;
  }
  return length;
}

/** กระแทกโล่: สัดส่วนระยะกระเด็นที่เวลา u (0–1 ของ knockback.ms) ตาม V102b control.mjs: 1 - (1 - u)^3 */
export function knockbackProgress(u: number): number {
  return easeOut(clamp01(u));
}

/** แทงเปิดทาง: ตัวที่อยู่ในทางพุ่งช่วง [fromD, toD] (ระยะตามแนวพุ่ง) และห่างเส้นกลางไม่เกิน width/2 (V100 crossed) */
export function inCorridor(origin: Point, angle: number, fromD: number, toD: number, width: number, p: Point): number | undefined {
  const x = p.x - origin.x;
  const y = p.y - origin.y;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const d = x * c + y * s;
  if (d < fromD - 1e-6 || d > toD + 1e-6 || Math.abs(y * c - x * s) > width / 2 + 1e-6) return undefined;
  return d;
}
