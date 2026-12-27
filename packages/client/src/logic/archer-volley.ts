// (G5.109 แชมป์ 27 ธ.ค. 2026) เจ้าของสั่ง: สามศรไล่เงามีคูลดาวน์ 2 วินาที นับจากเริ่มร่าย · เซิร์ฟเวอร์ตัดสิน (FieldRoom skillReadyAt)
// ฝั่งเครื่องผู้เล่น: ระหว่างรอยิงปกติต่อ ครบเวลาแล้วสามศรออกเอง ทั้งตอนกดค้าง แตะครั้งเดียว และ AUTO
import { GAME_RULES, TUNING } from "../config/tuning.ts";

/** ส่งล่วงหน้าได้เท่านี้ เซิร์ฟเวอร์เก็บไว้แล้วเริ่มร่ายตรงเวลาที่คูลดาวน์หมด */
const EARLY_MS = Math.max(0, GAME_RULES.inputBufferMs - TUNING.sendSafetyMs);
/** แตะครั้งเดียวรอได้นานเท่านี้หลังยิงได้ (เท่าท่าอื่นของ Archer) */
const TAP_MS = 850;

export const volleyReady = (serverNow: number, readyAt: number): boolean => serverNow + EARLY_MS >= readyAt;

/** แตะปุ่มตอนนี้ จำไว้ถึงเมื่อไร (นาฬิกาเดียวกับ now) · recovery = เวลาที่ลูกปกติลูกล่าสุดอาจยังไม่จบตอนคูลดาวน์หมด */
export const volleyTapUntil = (now: number, serverNow: number, readyAt: number, recovery: number): number => {
  const wait = Math.max(0, readyAt - serverNow);
  return now + wait + (wait > 0 ? recovery : 0) + TAP_MS;
};
