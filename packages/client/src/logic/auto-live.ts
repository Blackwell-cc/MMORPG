// (G12.15 แชมป์ 23 ธ.ค.) เจ้าของสั่งจากรอบเล่นจริง: ตั้งค่า AUTO แล้วมีผลทันที ไม่มีปุ่มบันทึกหรือตกลง
// ส่วนที่ไม่แตะหน้าเว็บ (ทดสอบได้ด้วย node): ปุ่ม AUTO ทำอะไร · เขียนค่าลงเครื่องแบบรอสั้น ๆ · ทนสัญญาณหลุดสั้น ๆ
import { autoChoice, type AutoChoice } from "./auto-hunt.ts";

/** สัญญาณหลุดหรือสถานะห้องหายชั่วครู่ ไม่จบการล่า: รอได้นานเท่านี้ (มิลลิวินาที) ก่อนหยุด */
export const AUTO_BLIP_MS = 2000;
/** เขียนค่าตั้ง AUTO ลงเครื่องหลังเลิกขยับนานเท่านี้ (ลากแถบเลื่อนไม่เขียนทุกพิกเซล) · ค่าในเกมเปลี่ยนทันที */
export const AUTO_SAVE_DELAY_MS = 200;

/**
 * กดปุ่มบนแถบ AUTO: settings = ปุ่มฟันเฟือง (เปิดหน้าตั้งค่า) · ไม่ใช่ = ปุ่ม AUTO (เริ่ม/หยุด)
 * (G12.15) เปิดหน้าตั้งค่าตอนกำลังล่า ไม่หยุดล่าแล้ว
 */
export function autoPress(running: boolean, settings: boolean): "stop" | "open" | "start" {
  if (settings) return "open";
  return running ? "stop" : "start";
}

/** ข้อความปุ่มหลักในหน้าต่าง AUTO: บอกสถานะตอนนี้ด้วยสิ่งที่กดแล้วจะเกิด */
export function autoGoLabel(running: boolean): string {
  return running ? "■   หยุดล่า" : "▶   เริ่มล่า";
}

/**
 * ค่าตั้งที่ใช้ล่าไม่ได้ระหว่างล่า (เช่นไม่เหลือเป้าหรือท่าโจมตี):
 * หน้าต่างเปิดอยู่ = พักรอให้แก้ (ผู้เล่นกำลังติ๊ก) · หน้าต่างปิด = หยุดพร้อมเหตุผล · ไม่มีปัญหา = ล่าต่อ
 */
export function autoProblemStep(problem: string | undefined, windowOpen: boolean): "go" | "pause" | "stop" {
  if (!problem) return "go";
  return windowOpen ? "pause" : "stop";
}

/**
 * (G12.15) สัญญาณหรือสถานะห้องหายชั่วครู่: จำเวลาที่เริ่มหาย ถ้ากลับมาก่อน AUTO_BLIP_MS ล่าต่อ ไม่งั้นหยุด
 * ok = เห็นห้อง ตัวเรา และเชื่อมต่ออยู่ในเฟรมนี้
 */
export function autoBlip(lostAt: number | undefined, ok: boolean, now: number, limit = AUTO_BLIP_MS): { lostAt?: number; stop: boolean } {
  if (ok) return { stop: false };
  const since = lostAt ?? now;
  return now - since >= limit ? { lostAt: since, stop: true } : { lostAt: since, stop: false };
}

/**
 * ค่าที่หน้าต่างส่งมาระหว่างติ๊ก → ค่าที่ AUTO ใช้ทันที
 * autoChoice เติม "ไม่ติ๊กมอนเลย" เป็นทุกชนิด (ใช้กับค่าที่โหลดจากเครื่อง) · ตอนติ๊กสด ๆ ต้องคงเป็นว่าง
 * ไม่งั้นหน้าต่างบอก 0 ชนิดแต่ AUTO ยังล่าทุกตัวเงียบ ๆ · ว่างแล้ว canHunt บอกเหตุผล AUTO พักหรือหยุดพร้อมเหตุผล
 */
export function autoLiveChoice(draft: AutoChoice, types: readonly string[]): AutoChoice {
  const config = autoChoice(draft, types);
  if (!draft.targets.some((id) => types.includes(id))) config.targets = [];
  return config;
}

type Timer = unknown;
/** เขียนค่าล่าสุดหลังเงียบไป delay มิลลิวินาที · flush เขียนที่ค้างทันที (ก่อนโหลดใหม่ เปลี่ยนแมพ หรือปิดฉาก) */
export class SaveSoon<T> {
  private pending: { value: T } | undefined;
  private timer: Timer | undefined;
  constructor(
    private readonly write: (value: T) => void,
    private readonly delay = AUTO_SAVE_DELAY_MS,
    private readonly later: (fn: () => void, ms: number) => Timer = (fn, ms) => setTimeout(fn, ms),
    private readonly clear: (t: Timer) => void = (t) => clearTimeout(t as ReturnType<typeof setTimeout>),
  ) {}
  get waiting() { return !!this.pending; }
  push(value: T): void {
    this.pending = { value };
    if (this.timer !== undefined) this.clear(this.timer);
    this.timer = this.later(() => this.flush(), this.delay);
  }
  flush(): void {
    if (this.timer !== undefined) this.clear(this.timer);
    this.timer = undefined;
    const p = this.pending;
    this.pending = undefined;
    if (p) this.write(p.value);
  }
}
