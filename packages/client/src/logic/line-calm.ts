// (G9.95 แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) เน็ตของเกมว่างพอให้โหลดแมพข้างเคียงล่วงหน้าไหม
// วัดที่ 5 Mbit/s 80 ms: หลังจอเมือง → ทุ่งปิด คำตอบท่าตีรอหลังไฟล์ภาพที่ยังโหลด ปิงของเกมขึ้นถึง 994 ms
// โหลดแมพข้างเคียงจึงพักเมื่อ: ยังไม่มีปิงจริง · ปิงล่าสุดสูงกว่าปิงต่ำสุดช่วงหลังเกิน PING_HIGH_EXTRA_MS (คิวเน็ตยาว)
// · กำลังสู้ (เราออกท่า หรือมอนออกท่าใส่เรา ภายใน FIGHT_HOLD_MS)
// ปิงต่ำสุดเป็นค่าช่วงหลัง (PING_BEST_WINDOW_MS) ไม่ใช่ตลอดรอบเล่น: ผู้เล่นที่อยู่ไกล (ปิง 300 ms คงที่) ไม่ถูกพักตลอด

/** ปิงสูงกว่าปิงต่ำสุดช่วงหลังเกินเท่านี้ = คิวเน็ตยาว เกมกำลังรอ (ms) */
export const PING_HIGH_EXTRA_MS = 150;
/** ปิงต่ำสุดนับจากปิงที่ได้ช่วงนี้ (ms) · เกมปิงทุก 2 วินาที (TUNING.pingIntervalMs) = ราว 30 ค่า */
export const PING_BEST_WINDOW_MS = 60_000;
/** ออกท่าหรือโดนท่าแล้วนับว่ายังสู้อยู่นานเท่านี้ (ms) */
export const FIGHT_HOLD_MS = 3000;

export class LineCalm {
  private readonly samples: { at: number; ms: number }[] = [];
  private lastAt = 0;
  private fightAt = Number.NEGATIVE_INFINITY;

  /** ปิงจริงจากห้อง · at = เวลาที่ได้ค่านี้ (ค่าเดิมซ้ำ = ไม่นับซ้ำ) · at 0 = ยังไม่เคยได้ */
  ping(ms: number, at: number): void {
    if (!(at > 0) || at === this.lastAt || !(ms >= 0)) return;
    this.lastAt = at;
    this.samples.push({ at, ms });
    while (this.samples.length > 1 && at - this.samples[0]!.at > PING_BEST_WINDOW_MS) this.samples.shift();
  }

  /** เราออกท่า หรือมอนออกท่าใส่เรา */
  fight(now: number): void {
    this.fightAt = now;
  }

  /** กำลังสู้ (ออกท่าหรือโดนท่าภายใน FIGHT_HOLD_MS) = ไฟล์ล่วงหน้าที่ยังมาไม่ถึงครึ่งยกเลิกได้ */
  fighting(now: number): boolean {
    return now - this.fightAt < FIGHT_HOLD_MS;
  }

  /** true = เกมต้องใช้เน็ตตอนนี้ โหลดล่วงหน้าพักก่อน */
  held(now: number): boolean {
    if (this.fighting(now)) return true;
    const last = this.samples[this.samples.length - 1];
    if (!last) return true;
    let best = last.ms;
    for (const s of this.samples) best = Math.min(best, s.ms);
    return last.ms > best + PING_HIGH_EXTRA_MS;
  }
}
