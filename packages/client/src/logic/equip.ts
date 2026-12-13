// อุปกรณ์ขั้น B ฝั่งเครื่องผู้เล่น · ตรรกะล้วน ไม่มี DOM (เทสต์ด้วย node ได้) · Session B 14 ธันวาคม 2026
// เซิร์ฟเวอร์เป็นคนตัดสินว่าสวมได้ไหม ที่นี่ใช้ตารางเดียวกัน (data/equipment.ts) เพื่อบอกผู้เล่นก่อนส่งเท่านั้น · เลเวลต่ำสุดเป็นค่าทดลอง ยังไม่อนุมัติ
import type { EquipSlot } from "@upclass/shared";
import { equipmentOf } from "@upclass/shared/data/equipment.ts";

export type EquipState =
  /** ไม่ใช่อุปกรณ์ */
  | { kind: "none" }
  /** สวมได้ (หรือยังไม่รู้เลเวล: ให้เซิร์ฟเวอร์ตัดสิน) */
  | { kind: "ok"; slot: EquipSlot; minLevel: number }
  /** เลเวลไม่ถึง: ปุ่มสวมกดไม่ได้ */
  | { kind: "low"; slot: EquipSlot; minLevel: number };

export function equipStateOf(itemTypeId: string | undefined, level: number | undefined): EquipState {
  const def = itemTypeId ? equipmentOf(itemTypeId) : undefined;
  if (!def) return { kind: "none" };
  const low = level !== undefined && level < def.minLevel;
  return { kind: low ? "low" : "ok", slot: def.slot, minLevel: def.minLevel };
}
