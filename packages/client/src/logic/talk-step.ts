// (G10.70 แชมป์ ทีม E 26 ธ.ค. 2026 · เจ้าของสั่ง) ปุ่ม E ในหน้าคุย = "ทำเควสต่อ" ทุกขั้น
// อ่านข้อความถัดไป → รับ / ส่ง / ยืนยัน → เควสต่อไปจากคนเดียวกัน · กดหนึ่งครั้งไปหนึ่งขั้น
// ไม่มีอะไรให้ทำต่อแล้ว = E ไม่ทำอะไร (ปิดด้วย Esc ปุ่มปิด หรือเดินออกไป) E จึงไม่เคยอยู่ที่ "ปิด"
// (G10.79) หน้าคุยของเควสที่ขั้นต่อไปอยู่ที่อื่น: ปุ่มสุดท้าย = "ไปต่อ" (นำทางไปจุดหมาย) · คุยกับพ่อค้าหรือคนทั่วไปไม่มีปุ่มนี้
import type { TalkAction } from "./quest-offer.ts";

export type TalkStep =
  /** ยังมีข้อความถัดไป */
  | { kind: "next" }
  /** ข้อความสุดท้าย มีเรื่องให้ทำ: ปุ่มของหน้านี้ หรือเควสที่ทำต่อได้ตรงนี้ */
  | { kind: "act"; action: TalkAction }
  /** ข้อความสุดท้าย ไม่มีอะไรให้ทำแล้ว */
  | { kind: "end" };

/**
 * E ทำอะไรในหน้านี้ · ปุ่มของหน้านี้มาก่อนเควสที่ทำต่อได้ตรงนี้ (follow) แล้วจึงไปต่อที่อื่น (onward)
 * follow และ onward อ่านใหม่ทุกครั้ง: หน้าขอบคุณหลังส่งเควสเปิดก่อนเซิร์ฟเวอร์ส่งเควสถัดไปมา
 */
export function talkStep(index: number, count: number, action: TalkAction | undefined, follow?: () => TalkAction | undefined, onward?: () => TalkAction | undefined): TalkStep {
  if (index + 1 < count) return { kind: "next" };
  const act = action ?? follow?.() ?? onward?.();
  return act ? { kind: "act", action: act } : { kind: "end" };
}

/** เดินห่างจากจุดที่เปิดหน้าคุยเกินนี้ (พิกเซลโลก) = เดินออกจากการคุยแล้ว ปิดให้ */
export const TALK_WALK_AWAY = 160;

/**
 * (G15.63) หน้าต่างใหญ่ (สกิล กระเป๋า ตั้งค่า) เพิ่งเปิดระหว่างคุย = จบการคุย ไม่ให้หน้าคุยค้างทับปุ่มในหน้าต่าง
 * นับเฉพาะจังหวะที่เพิ่งเปิด: คุยขณะหน้าต่างเปิดอยู่แล้วต้องไม่ถูกปิดทันที
 */
export class TalkUnderWindow {
  private open = false;

  /** เรียกทุกเฟรม · true = ปิดหน้าคุย */
  update(windowOpen: boolean, talking: boolean): boolean {
    const opened = windowOpen && !this.open;
    this.open = windowOpen;
    return opened && talking;
  }
}

export function walkedAway(from: { x: number; y: number } | undefined, me: { x: number; y: number } | undefined): boolean {
  return !!from && !!me && Math.hypot(me.x - from.x, me.y - from.y) > TALK_WALK_AWAY;
}
