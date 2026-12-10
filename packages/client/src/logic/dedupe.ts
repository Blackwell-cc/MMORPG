// กันแสดงผลซ้ำ: เลขดาเมจต้องขึ้นครั้งเดียวต่อ (actionId, hitIndex, targetId) แม้ข้อความมาซ้ำ (เกณฑ์ข้อ 2)
import type { HitEvent, RewardEvent } from "@upclass/shared";

export function hitKey(e: Pick<HitEvent, "actionId" | "hitIndex" | "targetId">): string {
  return `${e.actionId}|${e.hitIndex}|${e.targetId}`;
}

export function rewardKey(e: Pick<RewardEvent, "playerId" | "monsterId">): string {
  return `${e.playerId}|${e.monsterId}`;
}

/**
 * จำคีย์ที่เคยเห็นแล้ว จำได้สูงสุด capacity คีย์ เกินแล้วลืมคีย์เก่าสุดก่อน
 * ข้อความซ้ำมักมาห่างกันไม่กี่วินาที จำไว้ 4096 คีย์จึงเหลือเฟือ
 */
export class SeenOnce {
  private readonly seen = new Set<string>();

  constructor(private readonly capacity = 4096) {}

  /** true เฉพาะครั้งแรกที่เห็นคีย์นี้ */
  first(key: string): boolean {
    if (this.seen.has(key)) return false;
    this.seen.add(key);
    if (this.seen.size > this.capacity) {
      const oldest = this.seen.values().next().value;
      if (oldest !== undefined) this.seen.delete(oldest);
    }
    return true;
  }

  get size(): number {
    return this.seen.size;
  }
}
