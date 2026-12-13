// ชนิดของที่ดรอปได้ในวง 1 · เจ้าของไฟล์: ลูกทีม ก
// ชื่อเป็นชื่อชั่วคราว ไอคอนและภาพรอเจ้าของอนุมัติงานของ Codex
// (ลูกทีม ข เพิ่ม 14 ธ.ค. ขั้น 3) ยา 4 ชนิด: ชื่อและจำนวนซ้อนมาจากตารางยา data/potions.ts (ตัวเลขยาอยู่ที่นั่นที่เดียว)

import { POTION, POTIONS } from "./potions.ts";

export const ITEM = {
  slimeJelly: "mat.slime-jelly",
  coin: "currency.coin",
  /** (ลูกทีม ข เพิ่ม 14 ธ.ค.) ยาฟื้นพลัง/มานา ขวดกลาง ขวดใหญ่ · ดู data/potions.ts */
  hpPotionM: POTION.hpM,
  hpPotionL: POTION.hpL,
  mpPotionM: POTION.mpM,
  mpPotionL: POTION.mpL,
} as const;

export type ItemTypeId = (typeof ITEM)[keyof typeof ITEM];

export interface ItemTypeDef {
  itemTypeId: string;
  name: string;
  /** วางซ้อนในช่องเดียวได้สูงสุดกี่ชิ้น */
  maxStack: number;
}

export const ITEM_TYPES: Readonly<Record<string, ItemTypeDef>> = {
  [ITEM.slimeJelly]: { itemTypeId: ITEM.slimeJelly, name: "เยลลี่สไลม์", maxStack: 99 },
  [ITEM.coin]: { itemTypeId: ITEM.coin, name: "เหรียญ", maxStack: 999_999 },
  ...Object.fromEntries(
    Object.values(POTIONS).map((p): [string, ItemTypeDef] => [p.itemTypeId, { itemTypeId: p.itemTypeId, name: p.name, maxStack: p.maxStack }]),
  ),
};
