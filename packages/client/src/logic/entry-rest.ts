// (G9.87 แชมป์ · เจ้าของสั่ง 24 ธ.ค. 2026) "โหลดข้อมูลในแมพนั้นให้เสร็จก่อนให้เข้าไป"
// เจ้าของสร้างตัวละครใหม่แล้วกด E รับเควสทันที: กล่องคุยและใบเควสยังไม่มีภาพ เพราะจอโหลดรอเฉพาะของในจอ
// ภาพของหน้าต่างเพิ่งเริ่มโหลดหลังจอเปิด (กล่องคุย 0.5 MB รูปมอนในใบเควส 1.8 MB กรอบกระดาน 1.1 MB)
//
// ของในจอครบแล้ว จอโหลดรอ "ของที่เหลือ" ต่อ: ภาพของทุกหน้าต่าง ภาพผู้พูด และไฟล์ที่เหลือของแมพ (G9.88)
// เน็ตช้าไม่ถูกขัง: ไม่คืบหน้า REST_QUIET_MS = เปิดเลย และไม่เกินเพดานเดิมของจอ
// (แมพมีมอน 55 วินาที เมือง 75 วินาที) · ที่ยังไม่มาโหลดต่อหลังเปิดตามคิวเดิม
// (G9.95 แชมป์ ทีม G 25 ธ.ค. 2026 · เจ้าของสั่ง "แมพโหลดครบก่อนให้เข้า") เลิกเพดานรอ 20 วินาที (REST_WAIT_MS เดิม):
// วัดที่ 5 Mbit/s 80 ms จอเปลี่ยนแมพเมือง → ทุ่งขึ้น "52/52" แต่ไฟล์ที่เหลือของทุ่ง 3–4 ไฟล์ (1.1–1.3 MB: พื้น 0-0 0-1 ประตูตะวันตก ถ้ำ)
// ยังโหลดอยู่ตอนจอเปิด คำตอบท่าตีแรกรอหลังไฟล์เหล่านั้น 583–781 ms · จอแรกเข้าเมืองก็ตัดไฟล์ที่เหลือของเมืองแบบเดียวกัน
// (ไฟล์เมือง 7–11 MB ยังโหลดระหว่างยืนและเดินไปประตู โหลดแมพข้างเคียงจึงไม่เริ่ม)
// ไม่ import จาก @upclass/shared: ใช้ในจอโหลดแรก

/** ของที่เหลือไม่เพิ่มขึ้นเลยนานเท่านี้ = ไม่รอแล้ว (ไฟล์เสียหรือเน็ตค้าง) */
export const REST_QUIET_MS = 8_000;
/** ส่วนของเปอร์เซ็นต์ที่กันไว้ให้ของที่เหลือ (ของในจอครบ = ไม่ขึ้น 99% แล้วค้าง) */
export const REST_PERCENT = 0.3;

export interface RestItems {
  done: number;
  total: number;
}

/** รวมหลายกลุ่มเป็นส่วนที่พร้อม 0–1 · ไม่มีอะไรเหลือ = 1 */
export function restShare(...groups: readonly (RestItems | undefined)[]): number {
  let done = 0;
  let total = 0;
  for (const g of groups) {
    if (!g || g.total <= 0) continue;
    total += g.total;
    done += Math.min(g.total, Math.max(0, g.done));
  }
  return total ? done / total : 1;
}

/** ภาพในจอ (view) กับของที่เหลือ (rest) รวมเป็นความคืบหน้าเดียว 0–1 · ไม่มี rest = เท่าภาพในจอ */
export function coverProgress(view: number, rest: number | undefined): number {
  if (rest === undefined) return view;
  return view * (1 - REST_PERCENT) + (view >= 1 ? rest * REST_PERCENT : 0);
}

/** ตัวตัดสินว่ายังรอของที่เหลืออยู่ไหม หนึ่งตัวต่อจอโหลดหนึ่งรอบ */
export class RestWait {
  private since: number | undefined;
  private best = -1;
  private movedAt = 0;
  private over = false;

  /**
   * เรียกเมื่อของในจอครบแล้ว · true = จอยังไม่เปิด
   * deadline = เวลาที่จอต้องเปิดแน่ ๆ (เพดานเดิมของจอ) · ปล่อยแล้วไม่กลับมารออีก
   * (G9.95) ของยังเข้ามา = รอต่อจนครบหรือถึงเพดานของจอ ไม่มีเพดานรอแยกอีก
   */
  holds(now: number, share: number, deadline: number = Number.POSITIVE_INFINITY): boolean {
    if (this.over) return false;
    this.since ??= now;
    if (share > this.best) {
      this.best = share;
      this.movedAt = now;
    }
    if (share >= 1 || now >= deadline || now - this.movedAt >= REST_QUIET_MS) this.over = true;
    return !this.over;
  }
}
