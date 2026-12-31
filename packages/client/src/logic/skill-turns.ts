// (G12.35 แชมป์ 31 ธ.ค. 2026) เจ้าของสั่ง: AUTO ต้องใช้สกิลที่เรียนและติ๊กไว้ครบทุกท่า
// ลำดับเดิมคือตามช่องบนแถบลัด ท่าแรกที่พร้อมได้ใช้เสมอ: มีท่าคูลดาวน์สั้นหลายท่า ท่าท้ายแถวไม่เคยได้คิว
// (วัดกับผู้พิทักษ์ 5 นาที: ศรเมล็ดพันธุ์ เวทดิน ท่าไขว้ และแสงระเบิด ใช้ 0 ครั้ง)
// ลำดับตามช่องยังเหมือนเดิม แต่ท่าที่พร้อมแล้วถูกข้ามครบ SKILL_TURN ครั้ง ได้ใช้ก่อน 1 ครั้ง

/** ท่าที่พร้อมถูกข้ามเท่านี้ครั้งแล้วได้คิวก่อน */
export const SKILL_TURN = 6;
/** ห้องปฏิเสธท่าเดิมติดกันเท่านี้ครั้ง = พักท่านั้น SKILL_REST_MS แล้วค่อยลองใหม่ (ระหว่างพักใช้ท่าอื่น) */
export const SKILL_REFUSED = 3;
export const SKILL_REST_MS = 5000;

export class SkillTurns {
  private ready: readonly string[] = [];
  private readonly passed = new Map<string, number>();
  private readonly no = new Map<string, number>();
  private readonly rest = new Map<string, number>();

  /** เรียงท่าที่พร้อมใช้ตอนนี้ (ไม่รวมท่าที่พักอยู่): ท่าที่ถูกข้ามครบแล้วขึ้นก่อน (ถูกข้ามมากสุดก่อน) ที่เหลือลำดับเดิม */
  order<T extends { id: string }>(all: readonly T[], now: number): T[] {
    const ready = all.filter((s) => (this.rest.get(s.id) ?? 0) <= now);
    this.ready = ready.map((s) => s.id);
    const due = (s: T) => { const n = this.passed.get(s.id) ?? 0; return n >= SKILL_TURN ? n : 0; };
    return ready.sort((a, b) => due(b) - due(a));
  }

  /** ท่าของเราที่เซิร์ฟเวอร์ยืนยันแล้ว (รวมตีธรรมดา) · บัฟและฮีลไม่นับ (isAttack = false) */
  acted(moveId: string, isAttack = true): void {
    this.no.delete(moveId);
    if (!isAttack) return;
    for (const id of this.ready) if (id !== moveId) this.passed.set(id, (this.passed.get(id) ?? 0) + 1);
    this.passed.delete(moveId);
  }

  /** ห้องไม่รับท่านี้ */
  refused(id: string, now: number): void {
    const n = (this.no.get(id) ?? 0) + 1;
    if (n < SKILL_REFUSED) return void this.no.set(id, n);
    this.no.delete(id);
    this.passed.delete(id);
    this.rest.set(id, now + SKILL_REST_MS);
  }

  clear(): void {
    this.ready = [];
    this.passed.clear();
    this.no.clear();
    this.rest.clear();
  }
}
