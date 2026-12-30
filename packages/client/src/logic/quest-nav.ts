// (G10.67 แชมป์ 25 ธ.ค. 2026) กล่องเควสไหนเป็นเจ้าของการนำทางตอนนี้
// เควสละกล่อง ปุ่มของแต่ละกล่องเริ่มนำทางของตัวเอง: กล่องที่นำทางอยู่เท่านั้นขึ้น "หยุดนำทาง"
// กดปุ่มของอีกกล่องระหว่างเดิน = หยุดของเดิมแล้วเริ่มของใหม่ทันที (สลับกล่องได้)
// เครื่องนำทางจริงอยู่ในฉาก (เควสหลักกับเส้นทางอาชีพใช้ตัวเดินเดียวกัน บทสอนใช้ auto-walk) ที่นี่จำแค่เจ้าของ

export type QuestNavOwner = "tutorial" | "main" | "class";

export class QuestNav {
  owner?: QuestNavOwner;

  /** walking = ตัวเดินของเควสตัวใดตัวหนึ่งกำลังทำงาน · stop = หยุดตัวเดินทั้งหมดของเควส */
  constructor(
    private readonly walking: () => boolean,
    private readonly stop: () => void,
  ) {}

  /** (G10.79) กำลังนำทางอยู่ ไม่ว่าของกล่องไหน */
  get active(): boolean {
    return this.walking();
  }

  /** กำลังนำทางให้กล่องนี้อยู่ไหม */
  isWalking(owner: QuestNavOwner): boolean {
    return this.owner === owner && this.walking();
  }

  /** กล่องนี้เริ่มนำทาง: กล่องอื่นกำลังเดินอยู่ = หยุดก่อน แล้วจำว่าเป็นของกล่องนี้ */
  take(owner: QuestNavOwner): void {
    if (this.owner !== owner && this.walking()) this.stop();
    this.owner = owner;
  }

  /** ทุกเฟรม: เดินจบหรือถูกหยุดแล้ว ไม่มีเจ้าของ */
  tick(): void {
    if (this.owner && !this.walking()) this.owner = undefined;
  }
}
