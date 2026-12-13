// ร้านยา: แถวแท็บซื้อและเงื่อนไขปุ่มใช้ยา · เพิ่มโดยหัวหน้า 13 ธันวาคม 2026
// คำนวณเพื่อแสดงและกันส่งคำขอที่รู้อยู่แล้วว่าไม่ผ่านเท่านั้น เซิร์ฟเวอร์ตัดสินเงิน ยา HP และคูลดาวน์เสมอ
// ปุ่ม "1" = ใช้ยา HP เป็นค่าทดลอง (ปุ่มที่ใช้อยู่: W A S D Q F E M Esc F8 F9 Shift)
import { BUY_MAX_QTY } from "@upclass/shared/data/shop.ts";
import { ITEM } from "@upclass/shared/data/items.ts";

/** ยาที่ปุ่มใช้ยากดใช้ */
export const HOTKEY_POTION = ITEM.hpPotionS;

export interface BuyRow {
  itemTypeId: string;
  name: string;
  price: number;
  /** จำนวนที่มีในกระเป๋า (รวมทุกกอง) */
  owned: number;
}

/** จำนวนต่อปุ่มซื้อ: 1 และเพดานต่อคำขอ */
export const BUY_STEPS: readonly number[] = BUY_MAX_QTY > 1 ? [1, BUY_MAX_QTY] : [1];

/** แถวในแท็บซื้อตามลำดับที่ร้านส่ง (ชนิดซ้ำข้าม · เหรียญไม่ขึ้น) */
export function buyRows(
  stock: readonly { itemTypeId: string; price: number }[],
  bag: readonly { itemTypeId?: string; qty: number }[],
  nameOf: (itemTypeId: string) => string,
): BuyRow[] {
  const rows: BuyRow[] = [];
  const seen = new Set<string>();
  for (const s of stock) {
    if (seen.has(s.itemTypeId) || s.itemTypeId === ITEM.coin) continue;
    seen.add(s.itemTypeId);
    rows.push({ itemTypeId: s.itemTypeId, name: nameOf(s.itemTypeId), price: s.price, owned: countOf(bag, s.itemTypeId) });
  }
  return rows;
}

/** ซื้อได้ไหม: ไม่มีคำขอค้าง จำนวน 1 ถึงเพดาน และเงินที่รู้พอ (ไม่รู้เงิน = ให้เซิร์ฟเวอร์ตัดสิน) */
export function canBuy(row: BuyRow, qty: number, coins: number | undefined, pending: boolean): boolean {
  if (pending || !Number.isInteger(qty) || qty < 1 || qty > BUY_MAX_QTY) return false;
  return coins === undefined || coins >= row.price * qty;
}

export function countOf(bag: readonly { itemTypeId?: string; qty: number }[], itemTypeId: string): number {
  return bag.reduce((sum, s) => sum + (s.itemTypeId === itemTypeId ? Math.max(0, s.qty) : 0), 0);
}

export type UseBlock = "not-here" | "dead" | "full-hp" | "cooldown" | "none-left" | "pending";

/**
 * กดใช้ยา: เหตุที่รู้แน่ฝั่งเครื่องผู้เล่นว่าไม่ควรส่ง (บอกผู้เล่นทันที ไม่ส่งคำขอ) · undefined = ส่งได้
 * cooldown ใช้ readyAt ที่เซิร์ฟเวอร์ตอบล่าสุดเทียบนาฬิกาเซิร์ฟเวอร์ที่ประมาณได้
 */
export function useBlock(s: { inField: boolean; hp: number; maxHp: number; owned: number; pending: boolean; serverNow: number; readyAt: number }): UseBlock | undefined {
  if (!s.inField) return "not-here";
  if (s.pending) return "pending";
  if (s.hp <= 0) return "dead";
  if (s.hp >= s.maxHp) return "full-hp";
  if (s.owned <= 0) return "none-left";
  if (s.serverNow < s.readyAt) return "cooldown";
  return undefined;
}
