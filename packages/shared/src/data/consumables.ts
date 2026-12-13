// ของใช้ที่กดใช้ได้ (ยา) · เพิ่มโดยหัวหน้า 13 ธันวาคม 2026 (ร้านยา HP วง 1)
// **ตัวเลขทั้งหมดเป็นค่าทดลอง ยังไม่อนุมัติ** เจ้าของรับทราบแล้วว่าใช้ทดสอบไปก่อน
// เซิร์ฟเวอร์ใช้ตารางนี้ตัดสินการใช้ยาเสมอ เครื่องผู้เล่นใช้แสดงผลเท่านั้น

import { ITEM } from "./items.ts";

export interface ConsumableDef {
  itemTypeId: string;
  /** ฟื้น HP เท่านี้ (ไม่เกิน HP สูงสุด) */
  heal: number;
  /** ใช้ครั้งถัดไปได้หลังจากนี้ (ms นาฬิกาเซิร์ฟเวอร์) · นับรวมทุกขวดในกลุ่ม cooldownGroup */
  cooldownMs: number;
  /** (ร้านยารอบ 2) ของในกลุ่มเดียวกันใช้คูลดาวน์ร่วมกัน (ยา HP ทุกขนาด = "hp") */
  cooldownGroup: string;
  status: "experimental";
}

export const CONSUMABLES: Readonly<Record<string, ConsumableDef>> = {
  // ร้านยารอบ 2 (เจ้าของเลือก 14 ธ.ค.): ฟื้น 40 / 100 / 250 · คูลดาวน์ร่วม 3000 ms · ค่าทดลอง ยังไม่อนุมัติ
  [ITEM.hpPotionS]: { itemTypeId: ITEM.hpPotionS, heal: 40, cooldownMs: 3000, cooldownGroup: "hp", status: "experimental" },
  [ITEM.hpPotionM]: { itemTypeId: ITEM.hpPotionM, heal: 100, cooldownMs: 3000, cooldownGroup: "hp", status: "experimental" },
  [ITEM.hpPotionL]: { itemTypeId: ITEM.hpPotionL, heal: 250, cooldownMs: 3000, cooldownGroup: "hp", status: "experimental" },
};

/** ใช้ได้ไหม ไม่ใช่ของใช้ = undefined */
export function consumableOf(itemTypeId: string): ConsumableDef | undefined {
  return Object.hasOwn(CONSUMABLES, itemTypeId) ? CONSUMABLES[itemTypeId] : undefined;
}
