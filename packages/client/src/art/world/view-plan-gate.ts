// (G18.87 แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) ประตูวางแผนไฟล์แมพ
// วัดที่ CPU ช้า 4 เท่า (coord/slow-laptop-g1883.md): requestView ไล่ทุกชิ้นพื้นและของประกอบและสร้าง Set ใหม่ทุกเฟรม
// แม้กล้องนิ่ง 1.7–2.9 ms ต่อเฟรม · ผลของแผนเปลี่ยนเมื่อกล้องเลื่อน ซูม ทิศเดินเปลี่ยน หรือไฟล์เข้า/ออก เท่านั้น
// จึงวางแผนใหม่เมื่อ: กล้องเลื่อน ≥ REPLAN_MOVE จากแผนก่อน · กรอบกล้องหรือสเกลถอดรหัสเปลี่ยน (ซูม)
// · เริ่ม/หยุดเดิน หรือเลี้ยวเกิน REPLAN_TURN_DEG · ไฟล์เสร็จ/ถูกคืนระหว่างเฟรม (กุญแจไฟล์เปลี่ยนจากที่ settle ไว้)
// · touch() · และทุก REPLAN_FRAMES เฟรมกันพลาด
// ไม่มี Phaser หรือ DOM (เทสต์ด้วย node: test/lighter-map-frame.test.ts)

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}
interface Dir {
  x: number;
  y: number;
}

/** กล้องเลื่อนเท่านี้ (หน่วยโลก ≈ 26 px จอที่ซูม 100%) จากแผนก่อน = วางแผนใหม่ */
export const REPLAN_MOVE = 32;
/** กล้องนิ่ง: วางแผนใหม่ทุกเท่านี้เฟรม */
export const REPLAN_FRAMES = 10;
/** ทิศเดินเปลี่ยนเกินเท่านี้ (องศา) จากแผนก่อน = วางแผนใหม่ (ไฟล์ด้านที่เดินไปได้ลำดับก่อน) */
export const REPLAN_TURN_DEG = 20;
const TURN_COS = Math.cos((REPLAN_TURN_DEG * Math.PI) / 180);

export class ViewPlanGate {
  private last?: { x: number; y: number; w: number; h: number; scale: number; heading?: Dir };
  private files?: string | number;
  private frames = 0;
  private forced = false;

  /** บังคับให้เฟรมหน้าวางแผน */
  touch(): void {
    this.forced = true;
  }

  /**
   * เฟรมนี้ต้องวางแผนไหม (เรียกครั้งเดียวต่อเฟรม ก่อนวางแผน) · files = กุญแจไฟล์ตอนต้นเฟรม (เทียบกับที่ settle ไว้)
   * true = จดค่านี้เป็นแผนล่าสุด
   */
  due(view: Rect, scale: number, heading: Dir | undefined, files: string | number): boolean {
    this.frames++;
    const l = this.last;
    const go =
      !l ||
      this.forced ||
      this.frames >= REPLAN_FRAMES ||
      files !== this.files ||
      Math.abs(view.x - l.x) >= REPLAN_MOVE ||
      Math.abs(view.y - l.y) >= REPLAN_MOVE ||
      Math.abs(view.width - l.w) > 0.5 ||
      Math.abs(view.height - l.h) > 0.5 ||
      scale !== l.scale ||
      !heading !== !l.heading ||
      (!!heading && !!l.heading && heading.x * l.heading.x + heading.y * l.heading.y < TURN_COS);
    if (!go) return false;
    this.last = { x: view.x, y: view.y, w: view.width, h: view.height, scale, ...(heading ? { heading: { ...heading } } : {}) };
    this.frames = 0;
    this.forced = false;
    return true;
  }

  /** ท้ายเฟรม: กุญแจไฟล์หลังแผนและการเริ่มโหลดของเฟรมนี้ (ที่เปลี่ยนเองในเฟรมไม่นับเป็นไฟล์เสร็จ) */
  settle(files: string | number): void {
    this.files = files;
  }
}
