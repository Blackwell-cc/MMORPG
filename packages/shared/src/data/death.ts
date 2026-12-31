// (G3.7 แชมป์ 25 ธ.ค. 2026 เจ้าของสั่ง) กติกาตอนล้ม: เลือกลุกตรงนั้นด้วยหยาดรุ่งอรุณ หรือกลับไปเกิดที่เมือง
// เซิร์ฟเวอร์ตัดสินทุกอย่าง (server rooms/death.ts) หน้าจออ่านตารางนี้ไปแสดงอย่างเดียว · ดันเจี้ยนมีกติกาแยก (G13.3)
import { ITEM } from "./items.ts";
import { expToNextLevel } from "./progression.ts";

export const DEATH = {
  /** ใช้ 1 ชิ้นลุกตรงที่ล้ม ไม่เสีย EXP */
  item: ITEM.dawnDrop,
  /** ไม่เลือกภายในเวลานี้ = กลับไปเกิดที่เมืองเอง */
  autoTownMs: 30_000,
  /** ลุกด้วยหยาดรุ่งอรุณแล้วมอนทำอะไรไม่ได้นานเท่านี้ · จบทันทีที่ผู้เล่นออกท่าโจมตี */
  safeMs: 3_000,
  /** Lv. 1–30 กลับเมืองฟรี ต่อจากนั้นเสีย EXP */
  expLossFromLevel: 31,
  /** เปอร์เซ็นต์ของ EXP ที่เลเวลนั้นต้องใช้ */
  expLossPct: 2,
  /** เพื่อนต้องอยู่ใกล้ผู้เล่นที่ล้มและอยู่ห้องเดียวกัน */
  partyRescueRange: 160,
  partyRescueRetryMs: 5_000,
  /** (G3.18) เพื่อนต้องยืนดึงนานเท่านี้ คนล้มจึงลุก */
  partyRescuePullMs: 5_000,
} as const;

/**
 * EXP ที่เสียเมื่อกลับไปเกิดที่เมือง · exp = EXP ที่สะสมในเลเวลนี้ · toNext = EXP ที่เลเวลนี้ต้องใช้ (0 = เลเวลสูงสุด ไม่เสีย)
 * ปัดลง และไม่เกิน EXP ที่มีในเลเวลนี้ จึงไม่ลดเลเวล · ใช้หยาดรุ่งอรุณไม่เรียกฟังก์ชันนี้ (ไม่เสีย)
 */
export function deathExpLoss(level: number, exp: number, toNext: number = expToNextLevel(level)): number {
  if (level < DEATH.expLossFromLevel || !(toNext > 0) || !(exp > 0)) return 0;
  return Math.min(exp, Math.floor((toNext * DEATH.expLossPct) / 100));
}
