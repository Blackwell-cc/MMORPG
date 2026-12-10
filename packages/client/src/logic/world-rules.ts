// กติกาเล็ก ๆ ฝั่งการแสดงผลที่ทดสอบได้โดยไม่ต้องเปิดเกม
import type { DropView } from "@upclass/shared";

/** สีของของบนพื้น: ของเรา (เก็บได้ก่อน) / ของคนอื่น (ยังเก็บไม่ได้) / ใครก็เก็บได้ */
export type DropClaim = "mine" | "other" | "free";

export function dropClaim(
  drop: Pick<DropView, "priorityOwnerId" | "priorityUntil">,
  myPlayerId: string | undefined,
  serverNow: number,
): DropClaim {
  if (!drop.priorityOwnerId || serverNow >= drop.priorityUntil) return "free";
  return myPlayerId !== undefined && drop.priorityOwnerId === myPlayerId ? "mine" : "other";
}

export interface ReconnectPlan {
  delay: number;
  minDelay: number;
  maxDelay: number;
  maxRetries: number;
}

/**
 * ตั้งค่าการต่อใหม่อัตโนมัติของ Colyseus ให้ลองต่อเนื่องครอบคลุมทั้งช่วงที่เซิร์ฟเวอร์เก็บตัวละครไว้
 * ค่าเริ่มต้นของ SDK ลอง 15 ครั้ง หน่วงสูงสุด 5 วินาที ซึ่งยาวเกินไปสำหรับช่วงแรก และไม่ตรงกับ 30 วินาที
 * SDK หน่วงครั้งที่ n = min(maxDelay, max(minDelay, 2^n × delay))
 */
export function reconnectPlan(windowSeconds: number, delay = 100, maxDelay = 2000): ReconnectPlan {
  const windowMs = windowSeconds * 1000;
  let total = 0;
  let n = 0;
  while (total < windowMs) {
    n++;
    total += Math.min(maxDelay, Math.max(delay, 2 ** n * delay));
  }
  return { delay, minDelay: delay, maxDelay, maxRetries: n };
}

/** เวลาที่เหลือของคูลดาวน์ฝั่งเกม (ไม่ต่ำกว่า 0) */
export function cooldownLeft(lastUsedAt: number, cooldownMs: number, now: number): number {
  return Math.max(0, lastUsedAt + cooldownMs - now);
}
