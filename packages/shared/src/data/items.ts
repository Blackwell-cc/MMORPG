// ชนิดของที่ดรอปได้ในวง 1 · เจ้าของไฟล์: ลูกทีม ก
// ชื่อเป็นชื่อชั่วคราว ไอคอนและภาพรอเจ้าของอนุมัติงานของ Codex

export const ITEM = {
  slimeJelly: "mat.slime-jelly",
  coin: "currency.coin",
  /** (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) ยาฟื้นพลังขวดเล็ก · ค่าฟื้นและคูลดาวน์ใน data/consumables.ts (ทดลอง) */
  hpPotionS: "potion.hp-s",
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
  // กองละ 99 = ค่าทดลอง ยังไม่อนุมัติ
  [ITEM.hpPotionS]: { itemTypeId: ITEM.hpPotionS, name: "ยาฟื้นพลังขวดเล็ก", maxStack: 99 },
};
