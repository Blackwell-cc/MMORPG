// ข้อความร้านค้า ฝั่งเครื่องผู้เล่น · เจ้าของไฟล์: ลูกทีม ค (r8 13 ธ.ค. · ร้าน D2 รอบ 11)
// ชนิดและชื่อข้อความมาจากภาษากลางของลูกทีม ข (r8: 442f341 · ร้าน D2: c74f145 รวมใน slice-1-hunt 3c9cf0b)
// C2S.sell { requestId, npcId, itemTypeId, qty } → S2C.sellResult (ขายทีละชนิด ใช้เมื่อเซิร์ฟเวอร์ยังไม่มีตะกร้า)
// C2S.sellCart { requestId, npcId, lines: {stackId, qty}[] } → S2C.sellCartResult · C2S.buyback { requestId, npcId, lines: {entryId, qty}[] } → S2C.buybackResult
// C2S.lockItem { requestId, stackId, locked } → S2C.lockResult · สำเร็จแล้วเซิร์ฟเวอร์ส่ง S2C.inventory ตามมาด้วย
// ทุกคำตอบมีกระเป๋าทั้งใบ: แทนที่ของเดิมทั้งใบ ห้ามบวก coinsGained / หัก coinsSpent เอง (หัวหน้ายืนยัน 13 ธ.ค.)
// ราคาที่ร้านรับซื้ออยู่ที่ InteractionEvent.shop.offers · สินค้า shop.stock · ซื้อคืน shop.buyback
import { C2S, S2C } from "@upclass/shared";
import type { BuybackEntry, InteractionEvent, InventorySnapshot } from "@upclass/shared";
import type { ItemStack } from "@upclass/shared/services.ts";

export type {
  BuybackEntry,
  BuybackFailReason,
  BuybackLine,
  BuybackMessage,
  BuybackResult,
  LockFailReason,
  LockItemMessage,
  LockResult,
  SellCartFailReason,
  SellCartLine,
  SellCartMessage,
  SellCartResult,
  SellFailReason,
  SellMessage,
  SellResult,
} from "@upclass/shared";

export const SELL_MESSAGE = C2S.sell;
export const SELL_RESULT_MESSAGE = S2C.sellResult;
export const SELL_CART_MESSAGE = C2S.sellCart;
export const SELL_CART_RESULT_MESSAGE = S2C.sellCartResult;
export const BUYBACK_MESSAGE = C2S.buyback;
export const BUYBACK_RESULT_MESSAGE = S2C.buybackResult;
export const LOCK_MESSAGE = C2S.lockItem;
export const LOCK_RESULT_MESSAGE = S2C.lockResult;

// (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) ซื้อจาก shop.stock และใช้ยา
export type { BuyFailReason, BuyMessage, BuyResult, UseItemFailReason, UseItemMessage, UseItemResult } from "@upclass/shared";
export const BUY_MESSAGE = C2S.buy;
export const BUY_RESULT_MESSAGE = S2C.buyResult;
export const USE_ITEM_MESSAGE = C2S.useItem;
export const USE_ITEM_RESULT_MESSAGE = S2C.useItemResult;
// (หัวหน้าเพิ่ม 14 ธ.ค. ร้านยารอบ 2) ซื้อทั้งตะกร้า
export type { BuyCartFailReason, BuyCartMessage, BuyCartResult } from "@upclass/shared";
export const BUY_CART_MESSAGE = C2S.buyCart;
export const BUY_CART_RESULT_MESSAGE = S2C.buyCartResult;

export type { BrewPotionMessage, BrewPotionResult, BrewPotionFailReason } from "@upclass/shared";
export const BREW_POTION_MESSAGE = C2S.brewPotion;
export const BREW_POTION_RESULT_MESSAGE = S2C.brewPotionResult;

// (Session B เพิ่ม 14 ธ.ค. อุปกรณ์ขั้น B) สวมและถอด · คำตอบมีกระเป๋าและ equipped ทั้งใบ
export type { EquipFailReason, EquipMessage, EquipResult, EquippedItem, EquipSlot, UnequipMessage } from "@upclass/shared";
export const EQUIP_MESSAGE = C2S.equip;
export const UNEQUIP_MESSAGE = C2S.unequip;
export const EQUIP_RESULT_MESSAGE = S2C.equipResult;

// (will เพิ่ม 14 ธ.ค. คลัง N10) ฝากและถอน · คำตอบมีกระเป๋าและคลังทั้งใบ แทนที่ของเดิมทั้งใบ
export type { StorageDepositMessage, StorageFailReason, StorageResult, StorageSnapshot, StorageWithdrawMessage, StoredStack } from "@upclass/shared";
export const STORAGE_DEPOSIT_MESSAGE = C2S.storageDeposit;
export const STORAGE_WITHDRAW_MESSAGE = C2S.storageWithdraw;
export const STORAGE_RESULT_MESSAGE = S2C.storageResult;

/** ชนิดการโต้ตอบที่เปิดร้าน (InteractionEvent.kind) */
export const SHOP_KIND = "shop";

/** ของที่ร้านรับซื้อ (หรือสินค้าที่ร้านขาย) ราคาต่อ 1 ชิ้น (เหรียญ) */
export interface ShopOffer {
  itemTypeId: string;
  price: number;
}

export interface ShopInfo {
  npcId: string;
  offers: ShopOffer[];
  /** สินค้าแท็บซื้อ (ว่าง = ร้านยังไม่มีระบบซื้อ) */
  stock: ShopOffer[];
  /** รายการซื้อคืน ใหม่สุดก่อน */
  buyback: BuybackEntry[];
  /**
   * เซิร์ฟเวอร์รองรับร้าน D2 (ส่ง stock และ buyback มาเป็นรายการ ลูกทีม ข ยืนยันว่าส่งเสมอ)
   * false = เซิร์ฟเวอร์รุ่นก่อน: ห้ามส่ง sellCart / buyback (ห้องที่ไม่มีตัวรับข้อความจะตัดการเชื่อมต่อ) ขายได้ทีละชนิดด้วย C2S.sell
   */
  cart: boolean;
}

function readOffers(raw: unknown): ShopOffer[] {
  const out: ShopOffer[] = [];
  if (!Array.isArray(raw)) return out;
  for (const o of raw as unknown[]) {
    if (typeof o !== "object" || o === null) continue;
    const { itemTypeId, price } = o as { itemTypeId?: unknown; price?: unknown };
    if (typeof itemTypeId === "string" && typeof price === "number" && Number.isFinite(price) && price >= 0) out.push({ itemTypeId, price });
  }
  return out;
}

/** รายการซื้อคืนจากเซิร์ฟเวอร์ · บรรทัดที่อ่านไม่ได้ข้ามไป ไม่เดา */
export function readBuyback(raw: unknown): BuybackEntry[] {
  const out: BuybackEntry[] = [];
  if (!Array.isArray(raw)) return out;
  for (const o of raw as unknown[]) {
    if (typeof o !== "object" || o === null) continue;
    const e = o as Partial<Record<keyof BuybackEntry, unknown>>;
    const num = (v: unknown) => typeof v === "number" && Number.isFinite(v);
    const count = (v: unknown) => num(v) && (v as number) >= 0;
    if (typeof e.entryId === "string" && e.entryId && typeof e.itemTypeId === "string" && count(e.qty) && count(e.price) && num(e.soldAt) && num(e.expiresAt)) {
      out.push({ entryId: e.entryId, itemTypeId: e.itemTypeId, qty: e.qty as number, price: e.price as number, soldAt: e.soldAt as number, expiresAt: e.expiresAt as number });
    }
  }
  return out;
}

/**
 * ร้านที่เซิร์ฟเวอร์เปิดให้: ราคาจาก e.shop.offers · npcId ที่ส่งในคำขอจาก e.shop.npcId
 * ไม่มี e.shop (ไม่ควรเกิด) = ร้านของ e.targetId ไม่มีราคา: หน้าร้านแสดงของในกระเป๋า แต่ขายไม่ได้
 * ราคาที่อ่านไม่ได้ (ไม่ใช่ตัวเลข ติดลบ) ข้ามไป ไม่เดา
 */
export function readShop(e: InteractionEvent): ShopInfo | undefined {
  if (e.kind !== SHOP_KIND) return undefined;
  const shop = e.shop;
  const npcId = typeof shop?.npcId === "string" && shop.npcId ? shop.npcId : e.targetId;
  const cart = Array.isArray(shop?.stock) && Array.isArray(shop?.buyback);
  return { npcId, offers: readOffers(shop?.offers), stock: readOffers(shop?.stock), buyback: readBuyback(shop?.buyback), cart };
}

/** กองของในกระเป๋าจากคำตอบที่มี inventory (InventorySnapshot) · อ่านไม่ได้ = undefined (ไม่เดา) */
export function inventoryOf(r: { inventory?: InventorySnapshot }): ItemStack[] | undefined {
  const stacks: unknown = (r.inventory as { stacks?: unknown } | undefined)?.stacks;
  return Array.isArray(stacks) ? (stacks as ItemStack[]) : undefined;
}

/** (r8) ชื่อเดิม: กระเป๋าจาก SellResult */
export const sellInventory = inventoryOf;
