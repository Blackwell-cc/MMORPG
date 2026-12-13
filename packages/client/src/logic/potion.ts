// ร้านยา: เงื่อนไขปุ่มใช้ยา · เพิ่มโดยหัวหน้า 13 ธันวาคม 2026 (แท็บซื้ออยู่ในร้าน D2: ui/shop-d2.ts)
// กันส่งคำขอที่รู้อยู่แล้วว่าไม่ผ่านเท่านั้น เซิร์ฟเวอร์ตัดสินยา HP และคูลดาวน์เสมอ
// ปุ่ม "1" = ใช้ยา HP เป็นค่าทดลอง (ปุ่มที่ใช้อยู่: W A S D Q F E M Esc F8 F9 Shift)
import { ITEM } from "@upclass/shared/data/items.ts";

/** ยาที่ปุ่มใช้ยากดใช้ */
export const HOTKEY_POTION = ITEM.hpPotionS;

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
