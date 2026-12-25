// กันแสดงผลซ้ำ: เลขดาเมจต้องขึ้นครั้งเดียวต่อ (actionId, hitIndex, targetId) แม้ข้อความมาซ้ำ (เกณฑ์ข้อ 2)
import type { HitEvent, RewardEvent } from "@upclass/shared";

export function hitKey(e: Pick<HitEvent, "actionId" | "hitIndex" | "targetId">): string {
  return `${e.actionId}|${e.hitIndex}|${e.targetId}`;
}

/**
 * (G9.92) มอนเกิดใหม่ใช้ monsterId เดิม: ใส่เลเวลและ EXP หลังได้รางวัลด้วย
 * ไม่อย่างนั้นฆ่าตัวเดิมรอบสองแล้วข้อความ EXP ไม่ขึ้น
 */
export function rewardKey(e: Pick<RewardEvent, "playerId" | "monsterId" | "level" | "exp">): string {
  return `${e.playerId}|${e.monsterId}|${e.level}|${e.exp}`;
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

  clear(): void {
    this.seen.clear();
  }
}

/**
 * (G9.92 แชมป์ 25 ธ.ค. 2026) ท่า ดาเมจ และรางวัลที่แสดงแล้วของห้องที่อยู่ตอนนี้
 * รหัสพวกนี้ไม่ซ้ำแค่ภายในห้องเดียว: เข้าห้องใหม่ต้องลืมทั้งหมด (roomChanged)
 * เดิมจำข้ามห้อง: วาร์ปแล้วคำตอบท่าตีของห้องใหม่ถูกทิ้งเพราะเลขซ้ำห้องก่อน
 * เกมจึงรอคำตอบจนครบ 2.5 วินาทีต่อการตีหนึ่งครั้ง และเลขดาเมจไม่ขึ้น
 */
export class RoomSeen {
  private readonly actions = new SeenOnce();
  private readonly hits = new SeenOnce();
  private readonly rewards = new SeenOnce(512);

  firstAction(actionId: string): boolean {
    return this.actions.first(actionId);
  }

  firstHit(e: Parameters<typeof hitKey>[0]): boolean {
    return this.hits.first(hitKey(e));
  }

  firstReward(e: Parameters<typeof rewardKey>[0]): boolean {
    return this.rewards.first(rewardKey(e));
  }

  roomChanged(): void {
    this.actions.clear();
    this.hits.clear();
    this.rewards.clear();
  }
}
