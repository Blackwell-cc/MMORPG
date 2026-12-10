// เลือกเป้าตีปกติ (มอนที่ใกล้เมาส์ที่สุด) และของที่จะเก็บ (ใกล้ตัวที่สุด)
// ผลนี้เป็นแค่ "ข้อเสนอ" ส่งไปกับคำขอ เซิร์ฟเวอร์ตรวจซ้ำเสมอ
import type { Vec2 } from "./input.ts";

export interface TargetCandidate {
  id: string;
  x: number;
  y: number;
  alive: boolean;
}

const dist2 = (a: Vec2, b: Vec2) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

/**
 * มอนที่ยังไม่ตายซึ่งอยู่ใกล้เมาส์ที่สุด โดยต้องอยู่ห่างตัวละครไม่เกิน maxFromPlayer
 * ระยะเท่ากันเลือกรหัสที่น้อยกว่า ผลจึงเหมือนเดิมทุกครั้ง
 */
export function pickNearestTarget(
  candidates: Iterable<TargetCandidate>,
  mouse: Vec2,
  player: Vec2,
  maxFromPlayer: number,
): string | undefined {
  const max2 = maxFromPlayer * maxFromPlayer;
  let best: TargetCandidate | undefined;
  let bestD = Infinity;
  for (const c of candidates) {
    if (!c.alive || dist2(c, player) > max2) continue;
    const d = dist2(c, mouse);
    if (d < bestD || (d === bestD && best !== undefined && c.id < best.id)) {
      best = c;
      bestD = d;
    }
  }
  return best?.id;
}

export interface PickupCandidate {
  id: string;
  x: number;
  y: number;
}

/** ของที่ใกล้ตัวที่สุดภายในระยะเก็บ */
export function pickNearestDrop(drops: Iterable<PickupCandidate>, player: Vec2, range: number): string | undefined {
  const max2 = range * range;
  let best: PickupCandidate | undefined;
  let bestD = Infinity;
  for (const d of drops) {
    const dd = dist2(d, player);
    if (dd > max2) continue;
    if (dd < bestD || (dd === bestD && best !== undefined && d.id < best.id)) {
      best = d;
      bestD = dd;
    }
  }
  return best?.id;
}

/** มุมจาก from ไป to เป็นเรเดียน ถ้าจุดเดียวกันคืน fallback */
export function aimAngle(from: Vec2, to: Vec2, fallback = 0): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return dx === 0 && dy === 0 ? fallback : Math.atan2(dy, dx);
}
