// ท่าล้มและลุกของผู้เล่น คำนวณจากสถานะเซิร์ฟเวอร์ (downAt, upAt) กับนาฬิกาเซิร์ฟเวอร์ที่ประมาณได้
// ฟังก์ชันล้วน ไม่แตะฉากหรือตัววาด · ฉากเรียกทุกเฟรมแล้วส่งผลให้ PlayerSprite.setLifePose
//
// ลำดับการตัดสิน:
// 1. downAt ใหม่กว่า upAt = ล้มอยู่ (นับเวลาจาก downAt)
// 2. HP หมดแต่เซิร์ฟเวอร์ยังไม่ส่ง downAt (เซิร์ฟเวอร์รุ่นเก่า) = ล้มอยู่ นับจากเวลาที่ฉากเห็น HP หมดครั้งแรก
// 3. upAt ภายใน getUpMs = กำลังลุก (นับเวลาจาก upAt)
// 4. นอกนั้นยืนปกติ
import type { LifePose } from "../view/renderer.ts";

export interface LifeFields {
  hp: number;
  downAt: number;
  upAt: number;
}

export interface LifePoseOptions {
  /** ความยาวท่าลุก (PLAYER.getUpMs) */
  getUpMs: number;
  /** เวลาเซิร์ฟเวอร์ที่ฉากเห็น HP หมดครั้งแรก ใช้เมื่อเซิร์ฟเวอร์ยังไม่ส่ง downAt */
  seenDownAt?: number;
}

export function lifePoseAt(p: LifeFields, serverNow: number, opts: LifePoseOptions): LifePose {
  const downAt = p.downAt > 0 ? p.downAt : 0;
  const upAt = p.upAt > 0 ? p.upAt : 0;
  if (downAt > 0 && downAt > upAt) return { kind: "down", elapsedMs: Math.max(0, serverNow - downAt) };
  if (p.hp <= 0) return { kind: "down", elapsedMs: Math.max(0, serverNow - (opts.seenDownAt ?? serverNow)) };
  if (upAt > 0 && serverNow - upAt < opts.getUpMs) return { kind: "getUp", elapsedMs: Math.max(0, serverNow - upAt) };
  return { kind: "alive" };
}

/**
 * เวลาเซิร์ฟเวอร์ที่ตัวนี้กลับมาเดินและตีได้ · ยืนอยู่ = -Infinity · ล้มอยู่ = +Infinity (รอเซิร์ฟเวอร์ให้ฟื้นก่อน)
 * ใช้ล็อก action-gate และความเร็วเดิน
 */
export function lifeLockedUntil(p: LifeFields, pose: LifePose, getUpMs: number): number {
  if (pose.kind === "down") return Number.POSITIVE_INFINITY;
  if (pose.kind === "getUp") return p.upAt + getUpMs;
  return Number.NEGATIVE_INFINITY;
}

/** สองท่านี้เหมือนกันพอที่ไม่ต้องส่งให้ตัววาดซ้ำ (เวลาในท่าต่างกันไม่ถึง 1 ms) */
export function samePose(a: LifePose | undefined, b: LifePose): boolean {
  if (!a || a.kind !== b.kind) return false;
  if (a.kind === "alive" || b.kind === "alive") return true;
  return Math.abs(a.elapsedMs - b.elapsedMs) < 1;
}
