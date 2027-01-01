// (G10.67 แชมป์ 25 ธ.ค. 2026) กล่องเควสไหนเป็นเจ้าของการนำทางตอนนี้
// เควสละกล่อง ปุ่มของแต่ละกล่องเริ่มนำทางของตัวเอง: กล่องที่นำทางอยู่เท่านั้นขึ้น "หยุดนำทาง"
// กดปุ่มของอีกกล่องระหว่างเดิน = หยุดของเดิมแล้วเริ่มของใหม่ทันที (สลับกล่องได้)
// เครื่องนำทางจริงอยู่ในฉาก (เควสหลักกับเส้นทางอาชีพใช้ตัวเดินเดียวกัน บทสอนใช้ auto-walk) ที่นี่จำแค่เจ้าของ

export type QuestNavOwner = "tutorial" | "main" | "class" | "gift" | "storage" | "guild";

/** (G10.79) เดินถึงแล้วยังไม่ได้คุยกับจุดหมาย: E พาไปหาต่อได้ในเวลานี้ */
export const QUEST_ARRIVE_MS = 8000;

export class QuestNav {
  owner?: QuestNavOwner;
  private arrivedAt?: number | undefined;

  /** walking = ตัวเดินของเควสตัวใดตัวหนึ่งกำลังทำงาน · stop = หยุดตัวเดินทั้งหมดของเควส */
  constructor(
    private readonly walking: () => boolean,
    private readonly stop: () => void,
    /** การเดินที่เพิ่งจบ จบเพราะถึงที่ (ไม่ใช่ผู้เล่นเดินเอง) */
    private readonly arrived: () => boolean = () => false,
    private readonly clock: () => number = () => performance.now(),
  ) {}

  /**
   * (G10.79) เพิ่งเดินถึงจุดหมาย แต่ยังไม่ได้คุยหรือทำขั้นนั้น · เน็ตช้าเซิร์ฟเวอร์ดึงตัวกลับได้เกือบร้อย px
   * คนอื่นจึงอยู่ใกล้กว่าคนของเควส: E ต้องเดินไปหาคนของเควสต่อ ไม่เปิดคุยกับคนข้าง ๆ
   */
  get unfinished(): boolean {
    return this.arrivedAt !== undefined && !this.walking() && this.clock() - this.arrivedAt < QUEST_ARRIVE_MS;
  }

  /** เปิดหน้าคุยหรือหน้าร้านได้แล้ว */
  settle(): void {
    this.arrivedAt = undefined;
  }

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
    this.arrivedAt = undefined;
  }

  /** ทุกเฟรม: เดินจบหรือถูกหยุดแล้ว ไม่มีเจ้าของ */
  tick(): void {
    if (!this.owner || this.walking()) return;
    // (G11.121) กระดานภารกิจไม่ใช่คนของเควส: ถึงแล้ว E เปิดกระดาน ไม่พาเดินไปเควสต่อ
    const board = this.owner === "guild";
    this.owner = undefined;
    this.arrivedAt = !board && this.arrived() ? this.clock() : undefined;
  }
}
