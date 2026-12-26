// (G2.18) จำสกิลที่กดระหว่างท่าเดิมยังไม่จบ แล้วปล่อยให้ร่ายทันทีที่ท่าเดิมจบ (Archer มีคิวของตัวเองใน queueArcher)
// เก็บแค่ปุ่มล่าสุดปุ่มเดียว และหมดอายุเองถ้าท่าเดิมไม่จบตามเวลา · ผลการร่ายยังเป็นของเซิร์ฟเวอร์

/** เผื่อเวลาหลังท่าเดิมควรจบ (เน็ตช้าหรือเฟรมช้า) ก่อนถือว่าการกดนั้นเก่าไปแล้ว */
export const SKILL_QUEUE_GRACE_MS = 500;

export class SkillQueue {
  private held: { id: string; until: number } | undefined;

  /** จำสกิลนี้ไว้แทนตัวเดิม · waitMs = เวลาที่เหลือของท่าปัจจุบัน */
  hold(id: string, now: number, waitMs: number): void {
    this.held = { id, until: now + Math.max(0, waitMs) + SKILL_QUEUE_GRACE_MS };
  }

  /** สกิลที่ต้องร่ายเฟรมนี้ (คืนครั้งเดียว) · free = สกิลนั้นส่งได้แล้วหรือยัง */
  take(now: number, free: (id: string) => boolean): string | undefined {
    const held = this.held;
    if (!held) return undefined;
    if (now > held.until) {
      this.held = undefined;
      return undefined;
    }
    if (!free(held.id)) return undefined;
    this.held = undefined;
    return held.id;
  }

  clear(): void {
    this.held = undefined;
  }
}
