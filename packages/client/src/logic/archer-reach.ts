// (G12.26 แชมป์ 27 ธ.ค. 2026) เจ้าของสั่ง: AUTO ของ Archer ต้องยิงไกลตามบัฟปีกหนุนศรและเนตรเวหา
// ระยะยิงเลขเดียวของเครื่องผู้เล่น: AUTO มอนที่คลิกไว้ ปุ่มสกิล และแถบบอกระยะ ใช้ shotRange ตัวเดียวกัน
// เซิร์ฟเวอร์ตรวจระยะเองสองครั้ง (rooms/mage.ts canCast): ตอนรับคำขอ และตอนปล่อยลูก
import { archerRange } from "@upclass/shared/data/archer.ts";

type Point = { x: number; y: number };

/** ตั้งแต่กดยิงจนลูกออกจากธนู ใช้เวลาไม่เกินนี้ (ง้าง 355 ms ตอนความเร็วโจมตีช้าสุดของ Novice 75% และเผื่อเน็ต) */
export const SHOT_LEAD_MS = 700;
/** AUTO เริ่มยิงเป้าใหม่ลึกจากสุดระยะเท่านี้ (มอนขยับนิดเดียวไม่หลุดระยะ) · เป้าที่ยิงอยู่ยิงต่อได้จนสุดระยะ */
export const SHOT_INSIDE = 5;
/** ตัวเดินหยุดลึกเข้าไปอีกเท่านี้ */
export const STOP_INSIDE = 3;

/** ระยะที่ยิงตอนนี้แล้วยังอยู่ในระยะตอนลูกออก · ปีกหนุนศรใกล้หมด = ใช้ระยะหลังบัฟหมดเลย ลูกที่ง้างอยู่จึงไม่หาย */
export const shotRange = (p: Parameters<typeof archerRange>[0], serverNow: number): number => archerRange(p, serverNow + SHOT_LEAD_MS);

/**
 * ห้องเห็นเราอยู่ในระยะแล้วหรือยัง · ตัวบนจอเดินนำห้องเล็กน้อย: หยุดเดินแล้วรอห้องตามมาถึงก่อนยิง (ราว 0.1 วินาที)
 * ไม่งั้นห้องปฏิเสธลูกแรก · ไม่รู้ตำแหน่งในห้อง = ไม่ห้าม
 */
export function shotLands(range: number, room: Point | undefined, mob: Point): boolean {
  return !room || Math.hypot(room.x - mob.x, room.y - mob.y) <= range;
}
