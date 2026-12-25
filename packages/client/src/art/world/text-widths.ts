// (G18.92 · แชมป์ ทีม H 25 ธ.ค. 2026) ความกว้างข้อความบนป้าย (ชื่อมอน ป้ายชื่อผู้เล่น) วัดครั้งเดียวต่อแบบ
// measureText ของข้อความไทยแพง: ผู้เล่น 30 คน = วัด 30 ครั้งทุกเฟรมแค่เพื่อจัดป้ายหลบกัน
// กุญแจ = ฟอนต์ทั้งบรรทัด (น้ำหนัก ขนาด ตระกูล) + สี + ข้อความที่วาดจริง (ป้ายผู้เล่น: เลเวล ชื่อ และข้อความอื่นที่จะวาดบนป้าย)
// ฟอนต์เว็บโหลดเสร็จ (รวมชุดอักษรไทยที่โหลดทีหลัง) = ล้างทั้งหมด แล้ววัดใหม่ในเฟรมถัดไป (ก่อนโหลดเสร็จ Chrome วัดด้วยฟอนต์สำรอง)

/** ส่วนของ document.fonts ที่ใช้ (เทสต์ส่งตัวปลอมได้) */
export type FontEvents = Pick<EventTarget, "addEventListener" | "removeEventListener">;

export class TextWidths {
  private readonly widths = new Map<string, number>();
  /** จำนวนครั้งที่วัดจริง (ให้เทสต์อ่าน) */
  measured = 0;

  constructor(private readonly limit = 512) {}

  /** ความกว้างของ text ในฟอนต์ font (หน่วยเดียวกับขนาดในฟอนต์) · วัดจริงครั้งแรกเท่านั้น ตอนวัดตั้ง ctx.font ให้ด้วย */
  width(ctx: Pick<CanvasRenderingContext2D, "font" | "measureText">, font: string, text: string, colour = ""): number {
    const key = `${font}\n${colour}\n${text}`;
    let w = this.widths.get(key);
    if (w === undefined) {
      ctx.font = font;
      w = ctx.measureText(text).width;
      this.measured++;
      if (this.widths.size >= this.limit) this.widths.clear();
      this.widths.set(key, w);
    }
    return w;
  }

  get size(): number {
    return this.widths.size;
  }

  clear(): void {
    this.widths.clear();
  }

  /** ล้างทุกครั้งที่ฟอนต์เว็บโหลดเสร็จ · คืนตัวเลิกฟัง */
  watch(fonts: FontEvents | undefined): () => void {
    if (!fonts) return () => {};
    const reset = (): void => this.clear();
    fonts.addEventListener("loadingdone", reset);
    return () => fonts.removeEventListener("loadingdone", reset);
  }
}
