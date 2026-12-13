// ของใช้ที่กดใช้ได้ (ยา) · เพิ่มโดยหัวหน้า 13 ธันวาคม 2026 (ร้านยา HP วง 1)
// **ตัวเลขทั้งหมดเป็นค่าทดลอง ยังไม่อนุมัติ** เจ้าของรับทราบแล้วว่าใช้ทดสอบไปก่อน
// เซิร์ฟเวอร์ใช้ตารางนี้ตัดสินการใช้ยาเสมอ เครื่องผู้เล่นใช้แสดงผลเท่านั้น

import { ITEM } from "./items.ts";

export interface ConsumableDef {
  itemTypeId: string;
  /** ฟื้น HP เท่านี้ (ไม่เกิน HP สูงสุด) */
  heal: number;
  /** ใช้ครั้งถัดไปได้หลังจากนี้ (ms นาฬิกาเซิร์ฟเวอร์) · นับรวมทุกขวดชนิดนี้ */
  cooldownMs: number;
  status: "experimental";
}

export const CONSUMABLES: Readonly<Record<string, ConsumableDef>> = {
  [ITEM.hpPotionS]: { itemTypeId: ITEM.hpPotionS, heal: 40, cooldownMs: 3000, status: "experimental" },
};

/** ใช้ได้ไหม ไม่ใช่ของใช้ = undefined */
export function consumableOf(itemTypeId: string): ConsumableDef | undefined {
  return Object.hasOwn(CONSUMABLES, itemTypeId) ? CONSUMABLES[itemTypeId] : undefined;
}
