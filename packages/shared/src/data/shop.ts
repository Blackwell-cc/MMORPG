// ร้านรับซื้อในเมือง · เจ้าของไฟล์: ลูกทีม ข (เพิ่ม 13 ธันวาคม 2026 รอบ 8)
// เจ้าของ 13 ธ.ค.: มอนไม่ดรอปเงิน ผู้เล่นได้เงินจากการขายของดรอปให้ร้านรับซื้อ (และตลาดกลางในอนาคต)
// เซิร์ฟเวอร์เป็นคนคิดเงินจากตารางนี้เสมอ เครื่องผู้เล่นส่งแค่ "ขายอะไร กี่ชิ้น"

import { ITEM } from "./items.ts";
import { POTION_SHOP_NPC_ID, POTIONS } from "./potions.ts";

/**
 * ราคาที่ร้านรับซื้อต่อชิ้น (เหรียญ) · ชนิดที่ไม่อยู่ในตารางขายไม่ได้ (รวมเหรียญเอง)
 * ข้อเสนอ รอเจ้าของอนุมัติ: เยลลี่ 2 เหรียญ = เฉลี่ย 1.2 ชิ้นต่อสไลม์ × 2 = 2.4 เหรียญต่อตัว
 * เท่ากับเหรียญที่เคยดรอปเฉลี่ย (โอกาส 60% × 2–6 เหรียญ = 2.4)
 */
export const SELL_PRICES: Readonly<Record<string, number>> = {
  [ITEM.slimeJelly]: 2,
  // (ลูกทีม ข เพิ่ม 14 ธ.ค.) ยา: ราคารับซื้อคืนจากตารางยา (ชั่วคราว รอเจ้าของ)
  ...Object.fromEntries(Object.values(POTIONS).flatMap((p) => (p.sellPrice === null ? [] : [[p.itemTypeId, p.sellPrice]]))),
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
 * (ลูกทีม ข 14 ธ.ค. ขั้น 3) ร้านรับซื้อในเมืองขายยา 4 ชนิด ราคาจากตารางยา data/potions.ts (ชั่วคราว รอเจ้าของ)
 * เซิร์ฟเวอร์ขายตามตารางนี้เสมอ (C2S.buy) · หน้าต่างร้านเห็นสินค้าเมื่อ SHOW_STOCK_IN_SHOP เปิด
 */
export const SHOP_STOCK: Readonly<Record<string, readonly ShopStockLine[]>> = {
  [POTION_SHOP_NPC_ID]: Object.values(POTIONS).map((p) => ({ itemTypeId: p.itemTypeId, price: p.buyPrice })),
};

/** สินค้าของร้านนี้ (สำเนา) · ไม่มี = [] */
export function shopStockOf(npcId: string): ShopStockLine[] {
  return Object.hasOwn(SHOP_STOCK, npcId) ? SHOP_STOCK[npcId]!.map((s) => ({ ...s })) : [];
}

/**
 * (ลูกทีม ข 14 ธ.ค. ขั้น 3) ส่งสินค้าไปให้หน้าต่างร้านเห็นไหม (InteractionEvent.shop.stock)
 * **ปิดไว้ก่อน**: แท็บซื้อของหน้าต่างร้านตอนนี้ยังกดยืนยันไม่ได้ (ทีม ค ต่อปุ่มหลัง V97) และ e2e เมืองตรวจว่าแท็บซื้อว่าง
 * ปิดอยู่ = หน้าต่างเห็นแท็บซื้อว่างเหมือนเดิม แต่ C2S.buy ซื้อได้ตาม SHOP_STOCK แล้ว (ทดสอบและโหมดจำลองใช้)
 * ต่อปุ่มซื้อเสร็จ: เปลี่ยนเป็น true บรรทัดเดียว แล้วแก้ e2e เมืองข้อ 8s ให้ตรวจสินค้าแทนแท็บว่าง
 */
export const SHOW_STOCK_IN_SHOP = false;

/** สินค้าที่ส่งไปกับหน้าต่างร้าน (ตาม SHOW_STOCK_IN_SHOP) */
export function advertisedStockOf(npcId: string, show: boolean = SHOW_STOCK_IN_SHOP): ShopStockLine[] {
  return show ? shopStockOf(npcId) : [];
}

/** (ลูกทีม ข 14 ธ.ค.) บรรทัดสูงสุดต่อการซื้อ 1 ครั้ง (กันข้อความใหญ่ผิดปกติ) · เกิน = "too-many-lines" (ข้อเสนอ) */
export const BUY_CART_MAX_LINES = 20;

/** ราคาขายต่อชิ้น ไม่รับซื้อ = undefined */
export function sellPriceOf(itemTypeId: string): number | undefined {
  return Object.hasOwn(SELL_PRICES, itemTypeId) ? SELL_PRICES[itemTypeId] : undefined;
}
