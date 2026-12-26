// ของใช้ที่กดใช้ได้ (ยา) · เพิ่มโดยหัวหน้า 13 ธันวาคม 2026 (ร้านยา HP วง 1)
// **ตัวเลขทั้งหมดเป็นค่าทดลอง ยังไม่อนุมัติ** เจ้าของรับทราบแล้วว่าใช้ทดสอบไปก่อน
// เซิร์ฟเวอร์ใช้ตารางนี้ตัดสินการใช้ยาเสมอ เครื่องผู้เล่นใช้แสดงผลเท่านั้น

import { ITEM } from "./items.ts";

export interface ConsumableDef {
  itemTypeId: string;
  /** ฟื้น HP เท่านี้ (ไม่เกิน HP สูงสุด) · ยา MP = 0 */
  heal: number;
  /**
   * (ยา MP · ลูกทีม ข 14 ธ.ค.) ฟื้น MP เท่านี้ (ไม่เกิน MP สูงสุด) · ไม่มี = ยา HP
   * ห้องทุ่งเติมที่มานาของห้อง (growth.mp) ไม่ใช่ HP · มานาไม่บันทึก ไม่ต้องแก้รุ่นไฟล์บันทึก
   */
  mp?: number;
  /** ใช้ครั้งถัดไปได้หลังจากนี้ (ms นาฬิกาเซิร์ฟเวอร์) · นับรวมทุกขวดในกลุ่ม cooldownGroup */
  cooldownMs: number;
  /** (ร้านยารอบ 2) ของในกลุ่มเดียวกันใช้คูลดาวน์ร่วมกัน (ยา HP ทุกขนาด = "hp") */
  cooldownGroup: string;
  status: "experimental";
}

/** (G7.124) ดื่มขวดถัดไปได้หลังเท่านี้ · เจ้าของสั่ง 26 ธ.ค. 2026 จาก 3 เหลือ 2.5 วินาที (ขวดเลือดและขวดมานานับแยกกัน) */
export const POTION_COOLDOWN_MS = 2500;

export const CONSUMABLES: Readonly<Record<string, ConsumableDef>> = {
  // ร้านยารอบ 2 (เจ้าของเลือก 14 ธ.ค.): ฟื้น 40 / 100 / 250 · คูลดาวน์ร่วม POTION_COOLDOWN_MS · ค่าทดลอง ยังไม่อนุมัติ
  [ITEM.hpPotionS]: { itemTypeId: ITEM.hpPotionS, heal: 40, cooldownMs: POTION_COOLDOWN_MS, cooldownGroup: "hp", status: "experimental" },
  [ITEM.hpPotionM]: { itemTypeId: ITEM.hpPotionM, heal: 100, cooldownMs: POTION_COOLDOWN_MS, cooldownGroup: "hp", status: "experimental" },
  [ITEM.hpPotionL]: { itemTypeId: ITEM.hpPotionL, heal: 250, cooldownMs: POTION_COOLDOWN_MS, cooldownGroup: "hp", status: "experimental" },
  // ยา MP ทุกขนาดใช้คูลดาวน์ร่วมกัน แยกจากยา HP · (G8.31) ฟื้น 30 / 80 / 200 MP (G4.26 เจ้าของอนุมัติ 23 ธ.ค. เดิม 16 / 40 / 100) คูลดาวน์ 3000 ms = **ค่าทดลอง รอเจ้าของ** (ขวดเล็กเพิ่มในร้านพริม B)
  [ITEM.mpPotionS]: { itemTypeId: ITEM.mpPotionS, heal: 0, mp: 30, cooldownMs: POTION_COOLDOWN_MS, cooldownGroup: "mp", status: "experimental" },
  [ITEM.mpPotionM]: { itemTypeId: ITEM.mpPotionM, heal: 0, mp: 80, cooldownMs: POTION_COOLDOWN_MS, cooldownGroup: "mp", status: "experimental" },
  [ITEM.mpPotionL]: { itemTypeId: ITEM.mpPotionL, heal: 0, mp: 200, cooldownMs: POTION_COOLDOWN_MS, cooldownGroup: "mp", status: "experimental" },
};

/** (ยา MP) ของนี้ฟื้น MP (ไม่ใช่ HP) */
export function restoresMp(def: ConsumableDef | undefined): boolean {
  return (def?.mp ?? 0) > 0;
}

/** ใช้ได้ไหม ไม่ใช่ของใช้ = undefined */
export function consumableOf(itemTypeId: string): ConsumableDef | undefined {
  return Object.hasOwn(CONSUMABLES, itemTypeId) ? CONSUMABLES[itemTypeId] : undefined;
}
