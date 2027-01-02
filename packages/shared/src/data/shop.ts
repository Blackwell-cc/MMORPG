import {PB40_ITEMS} from "./pb40-gear.ts";
import { COMMON_POOLS, COMMON_PRICE_RATE } from "./drop-rate.ts";
import { FOREST_ITEMS } from "./field-catalog.ts";
import { POTION_RECIPES } from "./recipes.ts";
import { SUN_ITEMS } from "./sun-gear.ts";
import { TRAINING } from "./training.ts";
// ร้านรับซื้อในเมือง · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 13 ธันวาคม 2026 รอบ 8)
// เจ้าของ 13 ธ.ค.: มอนไม่ดรอปเงิน ผู้เล่นได้เงินจากการขายของดรอปให้ร้านรับซื้อ (และตลาดกลางในอนาคต)
// เซิร์ฟเวอร์เป็นคนคิดเงินจากตารางนี้เสมอ เครื่องผู้เล่นส่งแค่ "ขายอะไร กี่ชิ้น"

import { EQUIPMENT_ITEM_IDS } from "./equipment.ts";
import { ITEM, isCharacterBound } from "./items.ts";

/**
 * (อุปกรณ์ ขั้น B · 14 ธ.ค.) ราคาซื้ออุปกรณ์ที่ช่างตีเหล็ก (เหรียญ) · **ค่าทดลอง ยังไม่อนุมัติ** (Claude ตั้งเอง เจ้าของให้ตั้งชื่อ ราคา เลเวลเอง)
 * ราคารับซื้อ = ครึ่งราคาปัดลง (คิดจากตารางนี้ที่เดียว)
 */
const LEGACY_EQUIPMENT_VALUES: Readonly<Record<string, number>> = {
  [ITEM.travelerSword]: 60, [ITEM.travelerShield]: 50, [ITEM.travelerOutfit]: 55, [ITEM.travelerPants]: 40,
  [ITEM.trackerSword]: 150, [ITEM.trackerShield]: 125, [ITEM.trackerOutfit]: 140, [ITEM.trackerPants]: 100,
  [ITEM.azureWolfSword]: 350, [ITEM.azureWolfShield]: 300, [ITEM.azureWolfOutfit]: 330, [ITEM.azureWolfPants]: 240,
  [ITEM.moonAlphaSword]: 800, [ITEM.moonAlphaShield]: 680, [ITEM.moonAlphaOutfit]: 750, [ITEM.moonAlphaPants]: 550,
  [ITEM.leatherCap]: 35,
};

/**
 * (G6.109 เจ้าของสั่ง 27 ธ.ค.) ของทั่วไปตกน้อยลง ร้านรับซื้อแพงขึ้น COMMON_PRICE_RATE เท่า ปัดเป็นจำนวนเต็ม
 * ราคาตั้งต้นยังเป็นของ Codex (ไฟล์ที่สร้างและ data/Monster/*.json ไม่แก้) ตัวคูณอยู่ข้างนอก
 * **ไม่ขึ้นราคาส่วนผสมยาของพริม** (ชบา ดอกระฆัง เยลลี่ เห็ดม่วง): ถ้าขึ้น ขายส่วนผสมแล้วซื้อยาจะถูกกว่าปรุงเอง
 */
export function lootPrice(itemTypeId: string, pool: string, price: number): number {
  return COMMON_POOLS.includes(pool) && !BREW_INGREDIENTS.has(itemTypeId) && !RAISED_ALREADY.has(itemTypeId) ? Math.round(price * COMMON_PRICE_RATE) : price;
}
const BREW_INGREDIENTS: ReadonlySet<string> = new Set(POTION_RECIPES.flatMap((r) => r.ingredients.map((i) => i.itemTypeId)));
/** (G4.65) ของซากนครสุริยศิลา: ตารางที่รับไว้ (coord/sun-ruins-52/drops/plan.json ช่อง price) คูณ 2.3 มาแล้ว ใช้ตามนั้น ไม่คูณซ้ำ */
const RAISED_ALREADY: ReadonlySet<string> = new Set([...SUN_ITEMS,...PB40_ITEMS].map((i) => i.id));
const raised = (pool: string, prices: Readonly<Record<string, number>>) =>
  Object.fromEntries(Object.entries(prices).map(([id, price]) => [id, lootPrice(id, pool, price)]));

/**
 * ราคาที่ร้านรับซื้อต่อชิ้น (เหรียญ) · ชนิดที่ไม่อยู่ในตารางขายไม่ได้ (รวมเหรียญเอง)
 * ข้อเสนอ รอเจ้าของอนุมัติ: เยลลี่ 2 เหรียญ = เฉลี่ย 1.2 ชิ้นต่อสไลม์ × 2 = 2.4 เหรียญต่อตัว
 * เท่ากับเหรียญที่เคยดรอปเฉลี่ย (โอกาส 60% × 2–6 เหรียญ = 2.4)
 */
export const SELL_PRICES: Readonly<Record<string, number>> = {
  // (G7.193) sell 0 = เครื่องประดับของแมพที่ยังไม่เปิด ยังไม่มีราคา
  ...Object.fromEntries(FOREST_ITEMS.filter((i) => i.sell > 0).map((i) => [i.id, lootPrice(i.id, i.pool, i.sell)])),
  ...Object.fromEntries(TRAINING.map(({ id, price }) => [id, Math.floor(price / 2)])),
  [ITEM.leafStaff]: 30, [ITEM.acornBow]: 50,
  [ITEM.slimeJelly]: 2,
  [ITEM.oakQuiver]: 25,
  [ITEM.oakGuard]: 40,
  [ITEM.sporeSage]: 40,
  [ITEM.rangerLeaf]: 40,
  [ITEM.puffcapBook]: 25,
  // (ร้านยารอบ 2 · เจ้าของเลือก 14 ธ.ค.) ขายคืนครึ่งราคาปัดลง · ค่าทดลอง ยังไม่อนุมัติ
  [ITEM.hpPotionS]: 4,
  [ITEM.hpPotionM]: 9,
  [ITEM.hpPotionL]: 21,
  // ยา MP รับซื้อครึ่งราคา ปัดเศษลง (เล็ก 2 · กลาง 9 · ใหญ่ 21) · **ค่าทดลอง รอเจ้าของ** (G8.31)
  [ITEM.mpPotionS]: 2,
  [ITEM.mpPotionM]: 9,
  [ITEM.mpPotionL]: 21,
  // (G7.117) หยาดรุ่งอรุณ ครึ่งราคาซื้อ 100 · ค่าทดลอง
  [ITEM.dawnDrop]: 50,
  // G7.155 · ตั๋วเดิมเคยขาย 1,500 จึงรักษาราคารับซื้อ 750 กันกำไรจากของเก่า
  [ITEM.skillResetTicket]: 750,
  [ITEM.statResetCard]: 75_000,
  // (อุปกรณ์ ขั้น B · 14 ธ.ค.) ครึ่งราคาซื้อปัดลง · ค่าทดลอง ยังไม่อนุมัติ
  ...Object.fromEntries(Object.entries(LEGACY_EQUIPMENT_VALUES).map(([id, price]) => [id, Math.floor(price / 2)])),
  // (G7.21 แชมป์ 15 ธ.ค. 2026) ของดรอปทุ่งใบอ่อน 26 ชิ้น · ราคา = sellPrice ใน data/Monster/*.json ของ Codex (meadow-01.md)
  // **ค่าทดลอง ยังไม่อนุมัติ** · ร้านรับซื้อรับ (all) · ทดสอบเทียบกับไฟล์ของ Codex ทุกครั้ง (server/test/youngleaf)
  [ITEM.hibiscus]: 2, [ITEM.bluebell]: 2, [ITEM.purpleMushroom]: 2,
  // (G6.109) วัตถุดิบและของซื้อขาย: ตัวเลขนี้คือราคาของ Codex ก่อนคูณ
  ...raised("material", { [ITEM.youngLeaf]: 3, [ITEM.shellShard]: 5, [ITEM.acornHusk]: 5, [ITEM.oldCloth]: 6 }),
  ...raised("trade", {
    [ITEM.clearSeed]: 2, [ITEM.capChip]: 2, [ITEM.fluff]: 3, [ITEM.wavePebble]: 3, [ITEM.resin]: 4, [ITEM.copperButton]: 5,
  }),
  [ITEM.dew]: 6, [ITEM.jellyPearl]: 25,
  [ITEM.spores]: 7, [ITEM.glassShroom]: 30,
  [ITEM.grassBraid]: 8, [ITEM.clover]: 35,
  [ITEM.rainbowShell]: 10, [ITEM.streamPearl]: 45,
  [ITEM.jadeWing]: 11, [ITEM.goldAcorn]: 55,
  [ITEM.campPin]: 13, [ITEM.silverBadge]: 65,
  [ITEM.amberRing]: 150,
};

/**
 * (ร้านยารอบ 2) ร้านไหนรับซื้ออะไร (รหัส NPC → ชนิด) · "all" = ทุกชนิดที่มีราคาใน SELL_PRICES
 * ร้านรับซื้อรับทุกอย่างที่มีราคา · พริมรับเฉพาะของที่ขายเอง: ยา HP และ MP อย่างละ 3 ขนาด และหยาดรุ่งอรุณ (G7.117)
 * (G8.31) พริมรับซื้อยา MP ด้วย: อนุมัติมากับร้านพริม B ที่เจ้าของเลือก (G8.28 ตัวเลือก B ยา HP/MP 6 ขนาด ซื้อ ขาย ซื้อคืน) · ราคารับซื้อ **ค่าทดลอง รอเจ้าของ**
 */
export const SHOP_BUYS: Readonly<Record<string, "all" | readonly string[]>> = {
  "town-buyer": "all",
  "potion-seller": [ITEM.hpPotionS, ITEM.hpPotionM, ITEM.hpPotionL, ITEM.mpPotionS, ITEM.mpPotionM, ITEM.mpPotionL, ITEM.dawnDrop, ITEM.skillResetTicket, ITEM.statResetCard],
  // (อุปกรณ์ ขั้น B) ช่างตีเหล็กรับซื้อเฉพาะอุปกรณ์ 17 ชิ้น
  smith: EQUIPMENT_ITEM_IDS,
};

// ---------- (รอบ 10 ร้าน D2) ตะกร้า ซื้อคืน สินค้า ----------
// เจ้าของอนุมัติ D2 (13 ธ.ค.) เฉพาะรูปแบบหน้าจอ · ราคา สินค้า ความจุ และกติกาซื้อคืนยังไม่อนุมัติ ห้ามเอาตัวเลขจากภาพตัวอย่าง

/** บรรทัดสูงสุดต่อตะกร้าขาย 1 ครั้ง (กันข้อความใหญ่ผิดปกติ) · เกิน = "too-many-lines" (ข้อเสนอ) */
export const SELL_CART_MAX_LINES = 50;

/**
 * กติกาซื้อคืน · **ข้อเสนอ รอเจ้าของ** (หัวหน้าเสนอ 13 ธ.ค.)
 * - เก็บการขาย maxEntries บรรทัดล่าสุดต่อผู้เล่น (บรรทัดเก่ากว่านั้นหายไป) นาน windowMs หลังขาย
 * - ซื้อคืนในราคาเดียวกับที่ขาย (ราคาต่อชิ้นตอนขาย ไม่ตามราคาปัจจุบัน) · ซื้อคืนบางส่วนได้ ไม่เกินที่ขาย
 * - บันทึกถาวร: อยู่รอดเมื่อต่อใหม่และปิดเปิดเซิร์ฟเวอร์ · เวลาเป็นนาฬิกาเซิร์ฟเวอร์
 */
export const BUYBACK_RULES = {
  status: "proposal",
  maxEntries: 10,
  windowMs: 30 * 60_000,
  price: "same-as-sale",
} as const;

/** บรรทัดสูงสุดต่อการซื้อคืน 1 ครั้ง = จำนวนรายการที่เก็บได้ */
export const BUYBACK_MAX_LINES = BUYBACK_RULES.maxEntries;

/** สินค้าที่ร้านขาย 1 รายการ (แท็บซื้อ) */
export interface ShopStockLine {
  itemTypeId: string;
  /** ราคาต่อชิ้น (เหรียญ) */
  price: number;
}

/**
 * สินค้าของแต่ละร้าน (รหัส NPC → รายการ) · ห้ามเติมจากภาพตัวอย่าง D2
 * ร้านพริม B ขายยา HP และ MP อย่างละ 3 ขนาด · ร้านรับซื้อ (town-buyer) รับซื้ออย่างเดียว
 * (G8.31) **(G4.26 เจ้าของอนุมัติ 23 ธ.ค.) ราคา HP 8 / 18 / 42 · MP 5 / 18 / 42 เหรียญ เดิม 12 / 30 / 75 = ค่าทดลอง รอเจ้าของ** (ยามานาขวดเล็กเพิ่มในร้านพริม B)
 */
export const SHOP_STOCK: Readonly<Record<string, readonly ShopStockLine[]>> = {
  "potion-seller": [
    { itemTypeId: ITEM.hpPotionS, price: 8 },
    { itemTypeId: ITEM.hpPotionM, price: 18 },
    { itemTypeId: ITEM.hpPotionL, price: 42 },
    { itemTypeId: ITEM.mpPotionS, price: 5 },
    { itemTypeId: ITEM.mpPotionM, price: 18 },
    { itemTypeId: ITEM.mpPotionL, price: 42 },
    // (G7.117 เจ้าของสั่ง 25 ธ.ค.) ราคาทดลอง
    { itemTypeId: ITEM.dawnDrop, price: 100 },
    // G7.155 · การ์ดคืนแต้มทั้งสองชนิด ราคาที่เจ้าของกำหนด
    { itemTypeId: ITEM.skillResetTicket, price: 150_000 },
    { itemTypeId: ITEM.statResetCard, price: 150_000 },
  ],
  // G8.33 เฉพาะของฝึกหัด ของเก่ารับซื้อและคืนของเดิมได้
  smith: TRAINING.map(({ id, price }) => ({ itemTypeId: id, price })),
};

/**
 * (ร้านยา) ซื้อได้ไม่เกินกี่ชิ้นต่อคำขอ (รอบ 2: ต่อบรรทัดในตะกร้า) · เกิน = "bad-qty"
 * **ค่าทดลอง ยังไม่อนุมัติ** เจ้าของ 14 ธ.ค. "ซื้อเท่าไหร่ก็ได้" → 9,999 กันข้อมูลผิดปกติ (ถ้าให้ทีมเลือกกลับไป 10)
 */
export const BUY_MAX_QTY = 9999;

/** (ร้านยา) ราคาขายต่อชิ้นของร้านนี้ ไม่ขาย = undefined */
export function buyPriceOf(npcId: string, itemTypeId: string): number | undefined {
  if (!Object.hasOwn(SHOP_STOCK, npcId)) return undefined;
  return SHOP_STOCK[npcId]!.find((s) => s.itemTypeId === itemTypeId)?.price;
}

/** สินค้าของร้านนี้ (สำเนา) · ไม่มี = [] */
export function shopStockOf(npcId: string): ShopStockLine[] {
  return Object.hasOwn(SHOP_STOCK, npcId) ? SHOP_STOCK[npcId]!.map((s) => ({ ...s })) : [];
}

/** (ร้านยารอบ 2) ร้าน npcId รับซื้อชนิดนี้ในราคาชิ้นละเท่าไร · ร้านไม่รับ/ไม่ใช่ร้าน = undefined */
export function sellPriceAt(npcId: string, itemTypeId: string): number | undefined {
  if (!Object.hasOwn(SHOP_BUYS, npcId)) return undefined;
  const buys = SHOP_BUYS[npcId]!;
  if (buys !== "all" && !buys.includes(itemTypeId)) return undefined;
  return sellPriceOf(itemTypeId);
}

/** (ร้านยารอบ 2) ราคารับซื้อทั้งหมดของร้าน npcId (ตามลำดับใน SELL_PRICES) */
export function sellOffersAt(npcId: string): { itemTypeId: string; price: number }[] {
  return Object.keys(SELL_PRICES).flatMap((itemTypeId) => {
    const price = sellPriceAt(npcId, itemTypeId);
    return price === undefined ? [] : [{ itemTypeId, price }];
  });
}

/** ราคาขายต่อชิ้น ไม่รับซื้อ = undefined (ไม่ดูร้าน · ร้านจริงใช้ sellPriceAt) · (G7.158) ของติดตัวละครไม่มีร้านไหนรับซื้อ */
export function sellPriceOf(itemTypeId: string): number | undefined {
  return !isCharacterBound(itemTypeId) && Object.hasOwn(SELL_PRICES, itemTypeId) ? SELL_PRICES[itemTypeId] : undefined;
}
