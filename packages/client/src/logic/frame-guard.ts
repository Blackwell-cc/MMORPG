// (G17.44) เฟรมเดียวพังต้องไม่หยุดทั้งเกม: เดิมข้อผิดพลาดใน update() หลุดออกไป Phaser เลิกขอเฟรมต่อ จอค้างจนรีเฟรช

/** พังติดกันเท่านี้เฟรม (ราว 2 วินาที) = ไม่ใช่สะดุดชั่วคราว บอกผู้เล่นให้รีเฟรช */
export const FRAME_FAILS_TO_TELL = 120;
/** กล่องเดิมของการเชื่อมต่อ (hud.setConnection) พร้อมปุ่มรีเฟรช · กดเองเท่านั้น หน้าไม่โหลดใหม่เอง */
export const FRAME_BROKEN = {
  text: "เกมสะดุด",
  hint: "รีเฟรชหน้าเพื่อเล่นต่อ ตัวละครและของยังอยู่ครบ",
  action: { label: "รีเฟรช", run: () => location.reload() },
} as const;
/** (G9.123) เหตุการณ์บน game.events: วาดพังติดกันนาน (true) หรือกลับมาวาดได้ (false) */
export const FRAME_BROKEN_EVENT = "frame:broken";
/** ชนิดข้อผิดพลาดที่ลงคอนโซลไม่เกินเท่านี้ */
const MAX_KINDS = 40;

export class FrameGuard {
  private readonly kinds = new Set<string>();
  private row = 0;

  /** log = ลงคอนโซลครั้งเดียวต่อชนิด · broken(true) = พังติดกันนาน · broken(false) = กลับมาเล่นได้แล้ว */
  constructor(private readonly log: (err: unknown) => void, private readonly broken: (on: boolean) => void) {}

  run(frame: () => void): void {
    try {
      frame();
    } catch (err) {
      this.note(err);
      if (++this.row === FRAME_FAILS_TO_TELL) this.tell(true);
      return;
    }
    if (this.row >= FRAME_FAILS_TO_TELL) this.tell(false);
    this.row = 0;
  }

  /**
   * (G9.123) ครอบทั้งก้าวของเกม (ฉาก + วาด): ภาพที่พังตอนวาดเคยหลุดไปถึง requestAnimationFrame ของ Phaser
   * ซึ่งไม่ขอเฟรมถัดไปอีก = เกมหยุดถาวร (จอโหลดค้างที่ 15%) · เรียกใน postBoot ก่อน Phaser เริ่มลูป
   */
  wrapStep(game: { step(time: number, delta: number): void }): void {
    const step = game.step.bind(game);
    game.step = (time, delta) => this.run(() => step(time, delta));
  }

  private tell(on: boolean): void {
    try {
      this.broken(on);
    } catch (err) {
      this.note(err);
    }
  }

  private note(err: unknown): void {
    // เลขในข้อความ (รหัส ตำแหน่ง) เปลี่ยนทุกครั้ง ไม่นับเป็นชนิดใหม่
    const kind = String(err).replace(/\d+/g, "#");
    if (this.kinds.has(kind) || this.kinds.size >= MAX_KINDS) return;
    this.kinds.add(kind);
    this.log(err);
  }
}
