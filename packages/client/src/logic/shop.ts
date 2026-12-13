// ร้านรับซื้อของ: จัดแถวจากราคาที่ร้านให้กับของในกระเป๋า · เจ้าของไฟล์: ลูกทีม ค (r8 13 ธ.ค.)
// คำนวณเพื่อแสดงอย่างเดียว ราคาจริงและเหรียญที่ได้จริงมาจากเซิร์ฟเวอร์ (SellResult.coinsGained)
import type { ShopOffer } from "../net/shop-protocol.ts";

export interface ShopRow {
  itemTypeId: string;
  name: string;
  /** จำนวนที่มีในกระเป๋า (รวมทุกกอง) */
  owned: number;
  /** ราคาต่อชิ้นที่ร้านบอก · undefined = ร้านไม่ได้บอกราคา (ขายไม่ได้) */
  price: number | undefined;
}

/**
 * แถวในหน้าร้าน: ของที่ร้านรับก่อน (ตามลำดับที่ร้านส่ง) แล้วตามด้วยของอื่นในกระเป๋าที่ร้านไม่รับ (ไม่มีปุ่มขาย)
 * เหรียญไม่ขึ้นเป็นแถว (อยู่แถบเงิน)
 */
export function shopRows(
  offers: readonly ShopOffer[],
  bag: readonly { itemTypeId?: string; qty: number }[],
  coinTypeId: string,
  nameOf: (itemTypeId: string) => string,
): ShopRow[] {
  const owned = new Map<string, number>();
  for (const s of bag) {
    if (!s.itemTypeId || s.itemTypeId === coinTypeId) continue;
    owned.set(s.itemTypeId, (owned.get(s.itemTypeId) ?? 0) + Math.max(0, s.qty));
  }
  const rows: ShopRow[] = [];
  const seen = new Set<string>();
  for (const o of offers) {
    if (seen.has(o.itemTypeId) || o.itemTypeId === coinTypeId) continue;
    seen.add(o.itemTypeId);
    rows.push({ itemTypeId: o.itemTypeId, name: nameOf(o.itemTypeId), owned: owned.get(o.itemTypeId) ?? 0, price: o.price });
  }
  for (const [itemTypeId, qty] of owned) {
    if (seen.has(itemTypeId)) continue;
    rows.push({ itemTypeId, name: nameOf(itemTypeId), owned: qty, price: undefined });
  }
  return rows;
}

/** ขายได้ไหม: ร้านบอกราคา มีของพอ และไม่มีคำขอขายค้างอยู่ */
export function canSell(row: ShopRow, qty: number, pending: boolean): boolean {
  return !pending && row.price !== undefined && qty >= 1 && row.owned >= qty;
}
