// ข้อความร้านค้า (ขายของ) ฝั่งเครื่องผู้เล่น · เจ้าของไฟล์: ลูกทีม ค (r8 13 ธ.ค.)
// ชื่อและรูปแบบตามที่หัวหน้ากำหนด: C2S.sell { requestId, npcId, itemTypeId, qty }
// และ S2C.sellResult { requestId, ok, reason?, itemTypeId, qty, coinsGained, inventory }
// ลูกทีม ข เพิ่มชนิดเหล่านี้ใน @upclass/shared/protocol.ts (ยังไม่รวมเข้าสาขานี้) · ไฟล์นี้อ่านชื่อจากภาษากลางถ้ามีแล้ว ไม่มีใช้ชื่อเดียวกันตรง ๆ
// รูปแบบตรงกับงานของลูกทีม ข ที่เห็นในเครื่อง 13 ธ.ค.: ราคาอยู่ที่ InteractionEvent.shop.offers · inventory เป็น InventorySnapshot
// เมื่อภาษากลางมีครบ เปลี่ยน import มาใช้ชนิดจากภาษากลางได้โดยไม่ต้องแก้ส่วนอื่น
import { C2S, S2C } from "@upclass/shared";
import type { InteractionEvent, InventorySnapshot } from "@upclass/shared";
import type { ItemStack } from "@upclass/shared/services.ts";

export const SELL_MESSAGE: string = (C2S as Partial<Record<"sell", string>>).sell ?? "sell";
export const SELL_RESULT_MESSAGE: string = (S2C as Partial<Record<"sellResult", string>>).sellResult ?? "sellResult";

/** ชนิดการโต้ตอบที่เปิดร้าน (InteractionEvent.kind) */
export const SHOP_KIND = "shop";

export interface SellMessage {
  requestId: string;
  npcId: string;
  itemTypeId: string;
  qty: number;
}

export interface SellResult {
  requestId: string;
  ok: boolean;
  /** too-far · not-shop · not-sellable · not-enough · bad-qty (SellFailReason ของลูกทีม ข) */
  reason?: string;
  itemTypeId: string;
  qty: number;
  coinsGained: number;
  /** กระเป๋าหลังขาย (ยังไม่รู้ว่าลูกทีม ข จะส่งเป็นรายการกองของ หรือ InventorySnapshot จึงรับทั้งสองแบบ) */
  inventory: ItemStack[] | InventorySnapshot;
}

/** ของที่ร้านรับซื้อ ราคาต่อ 1 ชิ้น (เหรียญ) */
export interface ShopOffer {
  itemTypeId: string;
  price: number;
}

/**
 * ร้านที่เซิร์ฟเวอร์เปิดให้ · ราคาอ่านจาก InteractionEvent.shop.offers (ลูกทีม ข) หรือ InteractionEvent.offers (ที่ถามหัวหน้าไว้)
 * ไม่มีราคา = แสดงของในกระเป๋า แต่ไม่มีราคาและไม่มีปุ่มขาย
 */
export function readShop(e: InteractionEvent): { npcId: string; offers: ShopOffer[] } | undefined {
  if ((e.kind as string) !== SHOP_KIND) return undefined;
  const shop = (e as { shop?: { npcId?: unknown; offers?: unknown } }).shop;
  const raw = shop?.offers ?? (e as { offers?: unknown }).offers;
  const npcId = typeof shop?.npcId === "string" && shop.npcId ? shop.npcId : e.targetId;
  const offers: ShopOffer[] = [];
  if (Array.isArray(raw)) {
    for (const o of raw as unknown[]) {
      if (typeof o !== "object" || o === null) continue;
      const { itemTypeId, price } = o as { itemTypeId?: unknown; price?: unknown };
      if (typeof itemTypeId === "string" && typeof price === "number" && Number.isFinite(price) && price >= 0) offers.push({ itemTypeId, price });
    }
  }
  return { npcId, offers };
}

/** กองของในกระเป๋าจาก SellResult.inventory (ทั้งแบบรายการและแบบ snapshot) · อ่านไม่ได้ = undefined (ไม่เดา) */
export function sellInventory(r: SellResult): ItemStack[] | undefined {
  const inv = r.inventory as unknown;
  if (Array.isArray(inv)) return inv as ItemStack[];
  if (typeof inv === "object" && inv !== null && Array.isArray((inv as InventorySnapshot).stacks)) return (inv as InventorySnapshot).stacks;
  return undefined;
}
