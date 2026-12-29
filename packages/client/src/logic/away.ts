// (G2.22) ผู้เล่นไม่ได้อยู่กับเกม: พับแท็บ สลับแอป หรือหน้าต่างเสียโฟกัส · ลูปเกมหยุดตอนพับ ทิศเดินล่าสุดจึงค้างที่เซิร์ฟเวอร์

export interface AwayPage {
  win: Pick<Window, "addEventListener" | "removeEventListener">;
  doc: Pick<Document, "addEventListener" | "removeEventListener" | "hidden">;
}

/**
 * ฟังว่าผู้เล่นออกจากเกม · onAway เรียกตอนออก (อาจซ้ำ: เสียโฟกัสแล้วพับ) · แตะหรือกดปุ่มใด ๆ = กลับมาแล้ว
 * blurLeaves คืน false = คอมที่หน้าเกมยังอยู่บนจอ (คลิกหน้าต่างอื่นข้าง ๆ): ปล่อยปุ่มที่ค้างอย่างเดียว
 * เดินตามคลิก นำทาง และตามเพื่อนยังเดินต่อเหมือนเดิม
 */
export class AwayWatch {
  private gone = false;

  constructor(
    private readonly onAway: (stillSeen: boolean) => void,
    private readonly page: AwayPage = { win: window, doc: document },
    private readonly blurLeaves: () => boolean = () => true,
  ) {
    const { win, doc } = page;
    win.addEventListener("blur", this.blur);
    win.addEventListener("focus", this.back);
    win.addEventListener("pointerdown", this.back, true);
    win.addEventListener("keydown", this.back, true);
    doc.addEventListener("visibilitychange", this.turn);
  }

  get away(): boolean {
    return this.gone;
  }

  destroy(): void {
    const { win, doc } = this.page;
    win.removeEventListener("blur", this.blur);
    win.removeEventListener("focus", this.back);
    win.removeEventListener("pointerdown", this.back, true);
    win.removeEventListener("keydown", this.back, true);
    doc.removeEventListener("visibilitychange", this.turn);
  }

  private readonly blur = (): void => (this.page.doc.hidden || this.blurLeaves() ? this.leave() : this.onAway(true));
  private readonly leave = (): void => {
    this.gone = true;
    this.onAway(false);
  };
  private readonly back = (): void => {
    this.gone = false;
  };
  private readonly turn = (): void => (this.page.doc.hidden ? this.leave() : this.back());
}
