// (G10.63 แชมป์) ยา HP หมดแล้วบอกให้ขายของที่โทบี้ แล้วซื้อยาที่พริม
// ใช้ยาขวดสุดท้าย หรือล้มตอนไม่มียาเหลือ และกระเป๋ามีของดรอปที่ขายได้ = บอกหนึ่งบรรทัด · ไม่เกินหนึ่งครั้งทุก POTION_HINT_GAP_MS
// ไม่ขึ้นระหว่างหน้าฟื้น (รอจนฟื้นแล้ว ไม่ทับข้อความบนหน้านั้น) · ร้านเปิดอยู่ (ขายยาให้พริมเอง) ไม่นับว่าใช้ยาหมด
import type { ItemStack } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { consumableOf } from "@upclass/shared/data/consumables.ts";
import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { sellPriceAt } from "@upclass/shared/data/shop.ts";

export const POTION_HINT_GAP_MS = 4 * 60_000;
export const POTION_HINT = "ยา HP หมดแล้ว · เอาของในกระเป๋าไปขายที่โทบี้ แล้วซื้อยาที่พริมในหมู่บ้าน";
const BUYER = "town-buyer";
const HP_POTIONS: readonly string[] = [ITEM.hpPotionS, ITEM.hpPotionM, ITEM.hpPotionL];

export function hpPotionCount(bag: Iterable<ItemStack>): number {
  let n = 0;
  for (const s of bag) if (HP_POTIONS.includes(s.itemTypeId)) n += s.qty;
  return n;
}

/** ของดรอปที่โทบี้รับซื้อ (ไม่นับเงิน ยา อุปกรณ์ และกองที่ล็อกไว้) */
export function hasSellableDrops(bag: Iterable<ItemStack>): boolean {
  for (const s of bag) {
    if (s.qty <= 0 || s.locked || s.itemTypeId === ITEM.coin || consumableOf(s.itemTypeId) || equipmentOf(s.itemTypeId)) continue;
    if (sellPriceAt(BUYER, s.itemTypeId) !== undefined) return true;
  }
  return false;
}

/** sellable อ่านเฉพาะตอนจะบอก (ไม่วนกระเป๋าทุกเฟรม) */
export type HintFrame = { now: number; down: boolean; potions: number; sellable: () => boolean; shopOpen: boolean };

export class PotionHint {
  private potions: number | undefined;
  private down = false;
  private pending = false;
  private shownAt = Number.NEGATIVE_INFINITY;

  /** เรียกทุกเฟรม · คืนข้อความเมื่อถึงเวลาบอก */
  frame(f: HintFrame): string | undefined {
    const usedLast = this.potions !== undefined && this.potions > 0 && f.potions === 0 && !f.shopOpen;
    const fell = f.down && !this.down && f.potions === 0;
    this.potions = f.potions;
    this.down = f.down;
    if (usedLast || fell) this.pending = true;
    if (f.potions > 0) this.pending = false;
    if (!this.pending || f.down) return undefined;
    this.pending = false;
    if (f.now - this.shownAt < POTION_HINT_GAP_MS || !f.sellable()) return undefined;
    this.shownAt = f.now;
    return POTION_HINT;
  }
}
