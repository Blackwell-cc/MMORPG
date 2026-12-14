// ชนิดของที่ดรอปได้ในวง 1 · เจ้าของไฟล์: ลูกทีม ก
// ชื่อเป็นชื่อชั่วคราว ไอคอนและภาพรอเจ้าของอนุมัติงานของ Codex

export const ITEM = {
  slimeJelly: "mat.slime-jelly",
  coin: "currency.coin",
  /** (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) ยาฟื้นพลังขวดเล็ก · ค่าฟื้นและคูลดาวน์ใน data/consumables.ts (ทดลอง) */
  hpPotionS: "potion.hp-s",
  /** (ร้านยารอบ 2 · 14 ธ.ค.) ยาฟื้นพลังขวดกลาง/ใหญ่ · ค่าทดลอง ยังไม่อนุมัติ */
  hpPotionM: "potion.hp-m",
  hpPotionL: "potion.hp-l",
  /** (ยา MP · ลูกทีม ข 14 ธ.ค.) ยาฟื้นมานาขวดกลาง/ใหญ่ · ชื่อตาม manifest V93 · ค่าฟื้น ราคา **ค่าทดลอง รอเจ้าของ** (data/consumables.ts · data/shop.ts) */
  mpPotionM: "potion.mp-m",
  mpPotionL: "potion.mp-l",
  /** (อุปกรณ์ ขั้น B · 14 ธ.ค.) อุปกรณ์ 17 ชิ้น ชื่อตาม art/final/items-v93/manifest.json · ชนิดและราคาเป็นค่าทดลอง ยังไม่อนุมัติ · ช่องสวมและเลเวลใน data/equipment.ts */
  travelerSword: "weapon.traveler-sword",
  travelerShield: "offhand.traveler-shield",
  travelerOutfit: "top.traveler-outfit",
  travelerPants: "bottom.traveler-pants",
  trackerSword: "weapon.tracker-sword",
  trackerShield: "offhand.tracker-shield",
  trackerOutfit: "top.tracker-outfit",
  trackerPants: "bottom.tracker-pants",
  azureWolfSword: "weapon.azure-wolf-sword",
  azureWolfShield: "offhand.azure-wolf-shield",
  azureWolfOutfit: "top.azure-wolf-outfit",
  azureWolfPants: "bottom.azure-wolf-pants",
  moonAlphaSword: "weapon.moon-alpha-sword",
  moonAlphaShield: "offhand.moon-alpha-shield",
  moonAlphaOutfit: "top.moon-alpha-outfit",
  moonAlphaPants: "bottom.moon-alpha-pants",
  leatherCap: "hat.leather-cap",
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
  // (ร้านยารอบ 2) กองละ 9,999 = ค่าทดลอง ยังไม่อนุมัติ (เจ้าของ: "มีเท่าไหร่ก็ได้" · ถ้าให้ทีมเลือกกลับไป 99)
  [ITEM.hpPotionS]: { itemTypeId: ITEM.hpPotionS, name: "ยาฟื้นพลังขวดเล็ก", maxStack: 9999 },
  [ITEM.hpPotionM]: { itemTypeId: ITEM.hpPotionM, name: "ยาฟื้นพลังขวดกลาง", maxStack: 9999 },
  [ITEM.hpPotionL]: { itemTypeId: ITEM.hpPotionL, name: "ยาฟื้นพลังขวดใหญ่", maxStack: 9999 },
  // (ยา MP · ลูกทีม ข 14 ธ.ค.) กองละ 9,999 เท่ายา HP · ชื่อ = label ใน manifest V93 · ค่าทดลอง รอเจ้าของ
  [ITEM.mpPotionM]: { itemTypeId: ITEM.mpPotionM, name: "ยาฟื้นมานาขวดกลาง", maxStack: 9999 },
  [ITEM.mpPotionL]: { itemTypeId: ITEM.mpPotionL, name: "ยาฟื้นมานาขวดใหญ่", maxStack: 9999 },
  // (อุปกรณ์ ขั้น B) ชิ้นเดียวต่อช่อง ซ้อนไม่ได้ (maxStack 1) · **ค่าทดลอง ยังไม่อนุมัติ** · ชื่อ = label ใน manifest V93 ของ Codex
  [ITEM.travelerSword]: { itemTypeId: ITEM.travelerSword, name: "ดาบนักเดินทาง", maxStack: 1 },
  [ITEM.travelerShield]: { itemTypeId: ITEM.travelerShield, name: "โล่นักเดินทาง", maxStack: 1 },
  [ITEM.travelerOutfit]: { itemTypeId: ITEM.travelerOutfit, name: "เสื้อนักเดินทาง", maxStack: 1 },
  [ITEM.travelerPants]: { itemTypeId: ITEM.travelerPants, name: "กางเกงนักเดินทาง", maxStack: 1 },
  [ITEM.trackerSword]: { itemTypeId: ITEM.trackerSword, name: "ดาบพรานป่า", maxStack: 1 },
  [ITEM.trackerShield]: { itemTypeId: ITEM.trackerShield, name: "โล่พรานป่า", maxStack: 1 },
  [ITEM.trackerOutfit]: { itemTypeId: ITEM.trackerOutfit, name: "เสื้อพรานป่า", maxStack: 1 },
  [ITEM.trackerPants]: { itemTypeId: ITEM.trackerPants, name: "กางเกงพรานป่า", maxStack: 1 },
  [ITEM.azureWolfSword]: { itemTypeId: ITEM.azureWolfSword, name: "ดาบหมาป่าคราม", maxStack: 1 },
  [ITEM.azureWolfShield]: { itemTypeId: ITEM.azureWolfShield, name: "โล่หมาป่าคราม", maxStack: 1 },
  [ITEM.azureWolfOutfit]: { itemTypeId: ITEM.azureWolfOutfit, name: "เสื้อหมาป่าคราม", maxStack: 1 },
  [ITEM.azureWolfPants]: { itemTypeId: ITEM.azureWolfPants, name: "กางเกงหมาป่าคราม", maxStack: 1 },
  [ITEM.moonAlphaSword]: { itemTypeId: ITEM.moonAlphaSword, name: "ดาบจ่าฝูงจันทรา", maxStack: 1 },
  [ITEM.moonAlphaShield]: { itemTypeId: ITEM.moonAlphaShield, name: "โล่จ่าฝูงจันทรา", maxStack: 1 },
  [ITEM.moonAlphaOutfit]: { itemTypeId: ITEM.moonAlphaOutfit, name: "เสื้อจ่าฝูงจันทรา", maxStack: 1 },
  [ITEM.moonAlphaPants]: { itemTypeId: ITEM.moonAlphaPants, name: "กางเกงจ่าฝูงจันทรา", maxStack: 1 },
  [ITEM.leatherCap]: { itemTypeId: ITEM.leatherCap, name: "หมวกหนัง", maxStack: 1 },
};
