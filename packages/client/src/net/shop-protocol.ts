// ข้อความร้านค้า (ขายของ) ฝั่งเครื่องผู้เล่น · เจ้าของไฟล์: ลูกทีม ค (r8 13 ธ.ค.)
// ชนิดและชื่อข้อความมาจากภาษากลางของลูกทีม ข (442f341 รวมใน slice-1-hunt f132d60):
// C2S.sell { requestId, npcId, itemTypeId, qty } · S2C.sellResult { requestId, ok, reason?, itemTypeId, qty, coinsGained, inventory }
// ราคาที่ร้านรับซื้ออยู่ที่ InteractionEvent.shop.offers เท่านั้น (หัวหน้ายืนยัน 13 ธ.ค.) · เซิร์ฟเวอร์คิดเงินเองเสมอ
import { C2S, S2C } from "@upclass/shared";
import type { InteractionEvent, SellResult } from "@upclass/shared";
import type { ItemStack } from "@upclass/shared/services.ts";

export type { SellFailReason, SellMessage, SellResult } from "@upclass/shared";

export const SELL_MESSAGE = C2S.sell;
export const SELL_RESULT_MESSAGE = S2C.sellResult;

/** ชนิดการโต้ตอบที่เปิดร้าน (InteractionEvent.kind) */
export const SHOP_KIND = "shop";

/** ของที่ร้านรับซื้อ ราคาต่อ 1 ชิ้น (เหรียญ) */
export interface ShopOffer {
  itemTypeId: string;
  price: number;
}

/**
 * ร้านที่เซิร์ฟเวอร์เปิดให้: ราคาจาก e.shop.offers · npcId ที่ส่งใน C2S.sell จาก e.shop.npcId
 * ไม่มี e.shop (ไม่ควรเกิด) = ร้านของ e.targetId ไม่มีราคา: หน้าร้านแสดงของในกระเป๋า แต่ไม่มีราคาและไม่มีปุ่มขาย
 * ราคาที่อ่านไม่ได้ (ไม่ใช่ตัวเลข ติดลบ) ข้ามไป ไม่เดา
 */
export function readShop(e: InteractionEvent): { npcId: string; offers: ShopOffer[] } | undefined {
  if (e.kind !== SHOP_KIND) return undefined;
  const shop = e.shop;
  const npcId = typeof shop?.npcId === "string" && shop.npcId ? shop.npcId : e.targetId;
  const offers: ShopOffer[] = [];
  const raw: unknown = shop?.offers;
  if (Array.isArray(raw)) {
    for (const o of raw as unknown[]) {
      if (typeof o !== "object" || o === null) continue;
      const { itemTypeId, price } = o as { itemTypeId?: unknown; price?: unknown };
      if (typeof itemTypeId === "string" && typeof price === "number" && Number.isFinite(price) && price >= 0) offers.push({ itemTypeId, price });
    }
  }
  return { npcId, offers };
}

// ---------- (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) แท็บซื้อ ----------
export type { BuyFailReason, BuyMessage, BuyResult, UseItemFailReason, UseItemMessage, UseItemResult } from "@upclass/shared";

export const BUY_MESSAGE = C2S.buy;
export const BUY_RESULT_MESSAGE = S2C.buyResult;
export const USE_ITEM_MESSAGE = C2S.useItem;
export const USE_ITEM_RESULT_MESSAGE = S2C.useItemResult;

/** สินค้าที่ร้านขาย (InteractionEvent.shop.stock) · ราคาจากเซิร์ฟเวอร์เท่านั้น อ่านไม่ได้ข้ามไป ไม่เดา · ไม่มี = [] (ปิดแท็บซื้อ) */
export function readStock(e: InteractionEvent): ShopOffer[] {
  const raw: unknown = e.kind === SHOP_KIND ? e.shop?.stock : undefined;
  const stock: ShopOffer[] = [];
  if (!Array.isArray(raw)) return stock;
  for (const o of raw as unknown[]) {
    if (typeof o !== "object" || o === null) continue;
    const { itemTypeId, price } = o as { itemTypeId?: unknown; price?: unknown };
    if (typeof itemTypeId === "string" && typeof price === "number" && Number.isFinite(price) && price >= 0) stock.push({ itemTypeId, price });
  }
  return stock;
}

/** กองของในกระเป๋าจาก SellResult.inventory (InventorySnapshot) · อ่านไม่ได้ = undefined (ไม่เดา) */
export function sellInventory(r: SellResult): ItemStack[] | undefined {
  const stacks: unknown = (r.inventory as { stacks?: unknown } | undefined)?.stacks;
  return Array.isArray(stacks) ? (stacks as ItemStack[]) : undefined;
}
