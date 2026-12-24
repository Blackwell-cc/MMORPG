// ร้านยา: เงื่อนไขปุ่มใช้ยา · เพิ่มโดยหัวหน้า 13 ธันวาคม 2026 (แท็บซื้ออยู่ในร้าน D2: ui/shop-d2.ts)
// กันส่งคำขอที่รู้อยู่แล้วว่าไม่ผ่านเท่านั้น เซิร์ฟเวอร์ตัดสินยา HP และคูลดาวน์เสมอ
// (รอบ 2 · 14 ธ.ค.) เลิกปุ่ม "1" · ใช้ยาจากช่องลัด 1–8 (G2.12) ที่ผู้เล่นลากยาไปวาง (logic/hotbar-items.ts)

export function countOf(bag: readonly { itemTypeId?: string; qty: number }[], itemTypeId: string): number {
  return bag.reduce((sum, s) => sum + (s.itemTypeId === itemTypeId ? Math.max(0, s.qty) : 0), 0);
}

export type UseBlock = "not-here" | "dead" | "full-hp" | "full-mp" | "cooldown" | "none-left" | "pending";

/**
 * กดใช้ยา: เหตุที่รู้แน่ฝั่งเครื่องผู้เล่นว่าไม่ควรส่ง (บอกผู้เล่นทันที ไม่ส่งคำขอ) · undefined = ส่งได้
 * cooldown ใช้ readyAt ที่เซิร์ฟเวอร์ตอบล่าสุดเทียบนาฬิกาเซิร์ฟเวอร์ที่ประมาณได้
 * (ยา MP · ลูกทีม ข 14 ธ.ค.) mana = มี = ยา MP: ตรวจมานาเต็มแทน HP เต็ม · มานายังไม่รู้ (ยังไม่ได้ S2C.growth) = ไม่ทาย ให้เซิร์ฟเวอร์ตัดสิน
 */
export function useBlock(s: { inField: boolean; hp: number; maxHp: number; owned: number; pending: boolean; serverNow: number; readyAt: number; mana?: { mp?: number; maxMp?: number } }): UseBlock | undefined {
  if (!s.inField) return "not-here";
  if (s.pending) return "pending";
  if (s.hp <= 0) return "dead";
  if (s.mana) {
    if (s.mana.mp !== undefined && s.mana.maxMp !== undefined && s.mana.mp >= s.mana.maxMp) return "full-mp";
  } else if (s.hp >= s.maxHp) return "full-hp";
  if (s.owned <= 0) return "none-left";
  if (s.serverNow < s.readyAt) return "cooldown";
  return undefined;
}
