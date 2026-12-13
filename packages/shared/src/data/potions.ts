// ยาฟื้น HP / MP · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 14 ธันวาคม 2026 ขั้น 3)
// **ตัวเลขยาทุกตัวอยู่ที่ไฟล์นี้ที่เดียว** (ฟื้นเท่าไร คูลดาวน์ ราคาซื้อ ราคารับซื้อคืน ซ้อนได้กี่ขวด)
// ตารางของ (items.ts) ราคารับซื้อ (shop.ts SELL_PRICES) และสินค้าร้าน (shop.ts SHOP_STOCK) อ่านจากที่นี่ ห้ามเขียนตัวเลขซ้ำที่อื่น
//
// สถานะ: **ชั่วคราว รอเจ้าของ** · Codex ไม่มีตัวเลขยา (หัวหน้ายืนยัน 14 ธ.ค.) ลูกทีม ข ใส่ให้เล่นได้ก่อน
// ภาพ: ไอคอน V93 ที่เจ้าของผ่านแล้ว art/final/items-v93/png/{hp-m,hp-l,mp-m,mp-l}.png (ขวดเล็ก hp-s / mp-s ยังไม่ใช้)
// ชื่อเป็นชื่อในภาพของ Codex (manifest label) ชื่อจริงรอเจ้าของ

/** รหัสไอเทมยา (ตามที่เสนอใน coord/item-catalogue-decisions.md) */
export const POTION = {
  hpM: "potion.hp-m",
  hpL: "potion.hp-l",
  mpM: "potion.mp-m",
  mpL: "potion.mp-l",
} as const;

/** ค่าที่ยาฟื้น: hp = PlayerState.hp · mp = มานา (GrowthSeat.mp ส่งทาง S2C.growth) */
export type PotionStat = "hp" | "mp";

export interface PotionDef {
  itemTypeId: string;
  /** ชื่อชั่วคราว (จากภาพ) */
  name: string;
  /** ชื่อภาพใน art/final/items-v93 (png/<art>.png) */
  art: string;
  restores: PotionStat;
  /** ฟื้นครั้งละเท่านี้ (ไม่เกินค่าสูงสุด) */
  amount: number;
  /** กลุ่มคูลดาวน์: ใช้ยาขวดไหนก็ได้ในกลุ่มแล้วทั้งกลุ่มรอ cooldownMs (HP กับ MP แยกกัน) */
  cooldownGroup: PotionStat;
  cooldownMs: number;
  /** ราคาซื้อจากร้าน (เหรียญต่อขวด) */
  buyPrice: number;
  /** ร้านรับซื้อคืน (เหรียญต่อขวด) · null = ขายคืนไม่ได้ · ต้องน้อยกว่าราคาซื้อ (กันซื้อแล้วขายทำกำไร) */
  sellPrice: number | null;
  /** ซ้อนในช่องเดียวได้กี่ขวด */
  maxStack: number;
}

/** สถานะตัวเลขในตาราง (แสดงในรายงานและเอกสาร) */
export const POTION_NUMBERS_STATUS = "provisional" as const;

/**
 * ตารางยา · **ตัวเลขชั่วคราว รอเจ้าของ** · เหตุผลที่เลือก (ใช้ปรับได้):
 * - HP สูงสุด 100 ที่ Lv 1 ถึง 208 ที่ Lv 10 (data/player.ts) · ขวดกลาง 60 ≈ ครึ่งหลอดตอนต้นเกม · ขวดใหญ่ 150 ≈ เกือบเต็มหลอด Lv 10
 * - MP สูงสุด 120 (data/growth.ts ตัวอย่าง Codex) · สกิลกวาดใช้ 8 · ขวดกลาง 40 ≈ 5 ครั้ง · ขวดใหญ่ 100
 * - คูลดาวน์ 3 วินาทีต่อกลุ่ม: กดรัวกลางมอนไม่ได้ แต่ HP กับ MP ใช้คนละกลุ่ม
 * - ราคา: เยลลี่ขายได้ 2 เหรียญ (≈ 2.4 เหรียญต่อสไลม์) · ขวดกลาง HP 10 ≈ ล่า 4 ตัว · ขวดใหญ่ 25 ≈ 10 ตัว
 * - รับซื้อคืน ≈ หนึ่งในสี่ของราคาซื้อ (ปัดลง) · ซ้อน 99 เท่าเยลลี่
 */
export const POTIONS: Readonly<Record<string, PotionDef>> = {
  [POTION.hpM]: { itemTypeId: POTION.hpM, name: "ยาฟื้นพลังขวดกลาง", art: "hp-m", restores: "hp", amount: 60, cooldownGroup: "hp", cooldownMs: 3000, buyPrice: 10, sellPrice: 2, maxStack: 99 },
  [POTION.hpL]: { itemTypeId: POTION.hpL, name: "ยาฟื้นพลังขวดใหญ่", art: "hp-l", restores: "hp", amount: 150, cooldownGroup: "hp", cooldownMs: 3000, buyPrice: 25, sellPrice: 6, maxStack: 99 },
  [POTION.mpM]: { itemTypeId: POTION.mpM, name: "ยาฟื้นมานาขวดกลาง", art: "mp-m", restores: "mp", amount: 40, cooldownGroup: "mp", cooldownMs: 3000, buyPrice: 12, sellPrice: 3, maxStack: 99 },
  [POTION.mpL]: { itemTypeId: POTION.mpL, name: "ยาฟื้นมานาขวดใหญ่", art: "mp-l", restores: "mp", amount: 100, cooldownGroup: "mp", cooldownMs: 3000, buyPrice: 30, sellPrice: 7, maxStack: 99 },
};

/** ร้านที่ขายยา (รหัส NPC) · ใช้ร้านรับซื้อเดิมในเมือง (ยังไม่มีร้านยาที่คุยได้ ดู coord/potions-contract.md) */
export const POTION_SHOP_NPC_ID = "town-buyer";

/** ยาของรหัสนี้ ไม่ใช่ยา = undefined */
export function potionOf(itemTypeId: string): PotionDef | undefined {
  return Object.hasOwn(POTIONS, itemTypeId) ? POTIONS[itemTypeId] : undefined;
}
