// กติกามานา (ใช้สกิล ฟื้น ฟื้นหลังล้ม คืนเมื่อกำจัดมอน) · เจ้าของไฟล์: ลูกทีม ก (14 ธ.ค. 2026 ขั้น 2 ของ coord/growth-contract.md)
// ตัวเลขทั้งหมดอยู่ใน data/growth.ts (ค่าชั่วคราว รอเจ้าของ) · เซิร์ฟเวอร์ตัดสินด้วยฟังก์ชันเหล่านี้
// เครื่องผู้เล่นใช้ทายว่าเซิร์ฟเวอร์จะตอบ "no-mp" (ไม่เล่นท่าที่จะถูกปฏิเสธ) โหมดจำลองใช้ชุดเดียวกัน
//
// มานาเป็นจำนวนเต็มเสมอ · ส่วนที่ฟื้นไม่ถึง 1 เก็บไว้ใน carry (ไม่ส่งให้เครื่องผู้เล่น)
// ตีปกติและพุ่งไม่ใช้มานา · สกิลที่ไม่มีในตาราง data/growth.ts ใช้มานา 0
//
// ยามานา (ยังไม่มีไอเท็ม 14 ธ.ค.): ตอนนี้ยาฟื้นแค่ HP (FieldRoom.decideUse + data/consumables.ts)
// ถ้าจะเพิ่ม ให้มาคุยกับทีม ก: เติมที่ rt.growth.mp (ไม่เกิน maxMp แล้ว markDirty) ไม่ใช่ state.hp
// คูลดาวน์แยกกลุ่ม "mp" · ปฏิเสธเมื่อมานาเต็ม · มานาไม่ save จึงไม่ต้องแก้รุ่นไฟล์บันทึก

import { skillOf } from "../data/class-books.ts";
import { GROWTH } from "../data/growth.ts";
import { MANA_BY_RANK, MANA_TABLES } from "../data/mana-ranks.ts";

/** เหตุผลที่เซิร์ฟเวอร์ตอบเมื่อมานาไม่พอใช้สกิล */
export const REJECT_NO_MP = "no-mp";

/**
 * มานาที่สกิลนี้ใช้ต่อครั้งที่ระดับ rank (รหัสสกิล = moveId) · (G4.50) ที่เดียวของทั้งเกม: เซิร์ฟเวอร์ส่งระดับจริงของตัวละคร หน้าจอส่งระดับที่เซิร์ฟเวอร์บอก
 * ยังไม่เรียน (0) = ราคาของระดับ 1 · เกินระดับสูงสุด = ราคาของระดับสูงสุด · ท่าที่ Novice ยืมมา ให้ส่งรหัสสกิล Novice
 */
export function skillMpCost(moveId: string, rank: number): number {
  const table = MANA_BY_RANK.plan === "flat" ? undefined : MANA_TABLES[MANA_BY_RANK.plan][moveId];
  const step = Number.isFinite(rank) ? Math.max(1, Math.floor(rank)) : 1;
  const cost = table ? table[Math.min(table.length, step) - 1]! : skillOf(moveId)?.mpCost ?? 0;
  return Number.isFinite(cost) && cost > 0 ? Math.floor(cost) : 0;
}

/** มานาพอใช้สกิลนี้ที่ระดับนี้ไหม */
export function canPayMp(mp: number, moveId: string, rank: number): boolean {
  return mp >= skillMpCost(moveId, rank);
}

export interface MpRegen {
  mp: number;
  /** ส่วนที่ฟื้นไม่ถึง 1 ยกไปรอบหน้า */
  carry: number;
}

/**
 * ฟื้นมานาตามเวลา dtMs (ผู้เรียกตัดสินว่าตอนนี้ฟื้นได้ไหม เช่นไม่ล้ม ไม่หลุด) · เต็มแล้ว carry เป็น 0
 * perSecond ใส่ได้เพื่อทดสอบ (ค่าเริ่มต้นจากตาราง · null หรือ 0 = ไม่ฟื้น)
 */
export function regenMp(mp: number, maxMp: number, carry: number, dtMs: number, perSecond: number | null = GROWTH.mp.regenPerSecond): MpRegen {
  if (mp >= maxMp) return { mp: maxMp, carry: 0 };
  if (!perSecond || perSecond <= 0 || !(dtMs > 0)) return { mp, carry };
  const total = carry + (perSecond * dtMs) / 1000;
  // กันเศษทศนิยมสะสม (0.1 × 10 = 0.9999…) ไม่ให้ช้าไปหนึ่งรอบ
  const whole = Math.floor(total + 1e-9);
  if (whole <= 0) return { mp, carry: total };
  const next = Math.min(maxMp, mp + whole);
  return { mp: next, carry: next >= maxMp ? 0 : Math.max(0, total - whole) };
}

/** มานาหลังล้มแล้วฟื้นที่จุดเกิด (ตาราง: เต็มเหมือน HP หรือเท่าเดิม) */
export function mpAfterRespawn(mp: number, maxMp: number): number {
  return GROWTH.mp.refillOnRespawn ? maxMp : Math.min(mp, maxMp);
}

/**
 * มานาที่คืนเมื่อกำจัดมอน (สกิลติดตัว "แรงใจนักล่า") · ปิดในตาราง หรือยังไม่มีสกิล = 0
 * skillRanks = ระดับจริงของทุกสกิล (growth.skillRanks)
 */
export function huntRefund(skillRanks: Readonly<Record<string, number>>): number {
  const h = GROWTH.mp.huntRefund;
  const rank = Math.floor(skillRanks[h.skillId] ?? 0);
  if (!h.enabled || rank < 1) return 0;
  return Math.max(0, Math.floor(h.base + h.perRank * (rank - 1)));
}
