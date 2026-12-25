// (G12.22 แชมป์ ทีม G 26 ธ.ค. 2026) เจ้าของสั่ง: AUTO เก็บของไวเหมือนเดินเก็บเอง ไม่หยุดเก็บทีละชิ้น
// เดิม: หยุดเดินทุกชิ้น ขอชิ้นเดียวต่อรอบตัดสินใจ 140 ms และเลือกชิ้นที่ขอไปแล้วซ้ำระหว่างรอคำตอบ
// ตอนนี้: เดินผ่านแล้วขอทุกชิ้นที่เท้าแตะพร้อมกัน เลือกกองถัดไปทันที ไม่หยุดเดิน ไม่รอคำตอบ · เซิร์ฟเวอร์ให้ของแต่ละชิ้นครั้งเดียวเหมือนเดิม
import { distance, type AutoChoice, type Point } from "./auto-hunt.ts";
import { CONTACT_RADIUS } from "./walk-pickup.ts";

export type AutoDrop = Point & { id: string; gear: boolean };

/** ขอพร้อมกันได้ไม่เกินเท่านี้ชิ้นต่อครั้ง และเว้นระหว่างครั้งเท่านี้ = ไม่เกิน 50 คำขอต่อวินาที (ห้องรับทุกข้อความรวม 200 ต่อวินาที) */
export const LOOT_BATCH = 5;
export const LOOT_GAP_MS = 100;

/** ชิ้นนี้ผู้เล่นให้ AUTO เก็บไหม (อุปกรณ์ / ยา เหรียญ วัตถุดิบ) */
export const wantsDrop = (config: Pick<AutoChoice, "gear" | "loot">, gear: boolean): boolean => (gear ? config.gear : config.loot);

/** ของที่เท้าแตะตอนนี้ ใกล้ก่อน ไม่เกิน LOOT_BATCH · ระยะแตะเดียวกับเดินเก็บเอง */
export function touchedDrops(feet: Point, drops: readonly AutoDrop[]): string[] {
  return drops
    .map((d) => ({ id: d.id, d: distance(feet, d) }))
    .filter((d) => d.d <= CONTACT_RADIUS)
    .sort((a, b) => a.d - b.d)
    .slice(0, LOOT_BATCH)
    .map((d) => d.id);
}
