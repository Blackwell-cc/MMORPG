// (G12.22 แชมป์ ทีม G 26 ธ.ค. 2026) เจ้าของสั่ง: AUTO เก็บของไวเหมือนเดินเก็บเอง ไม่หยุดเก็บทีละชิ้น
// เดิม: หยุดเดินทุกชิ้น ขอชิ้นเดียวต่อรอบตัดสินใจ 140 ms และเลือกชิ้นที่ขอไปแล้วซ้ำระหว่างรอคำตอบ
// ตอนนี้: เดินผ่านแล้วขอทุกชิ้นที่เท้าแตะพร้อมกัน เลือกกองถัดไปทันที ไม่หยุดเดิน ไม่รอคำตอบ · เซิร์ฟเวอร์ให้ของแต่ละชิ้นครั้งเดียวเหมือนเดิม
import { PICKUP_RANGE } from "@upclass/shared";
import { distance, type AutoChoice, type Point } from "./auto-hunt.ts";
import { CONTACT_RADIUS } from "./walk-pickup.ts";

/** left (G12.27) = เหลือเวลาบนพื้นกี่มิลลิวินาที · ไม่มี = ไม่รู้ */
export type AutoDrop = Point & { id: string; gear: boolean; left?: number };

/** ขอพร้อมกันได้ไม่เกินเท่านี้ชิ้นต่อครั้ง และเว้นระหว่างครั้งเท่านี้ = ไม่เกิน 50 คำขอต่อวินาที (ห้องรับทุกข้อความรวม 200 ต่อวินาที) */
export const LOOT_BATCH = 5;
export const LOOT_GAP_MS = 100;

/** ชิ้นนี้ผู้เล่นให้ AUTO เก็บไหม (อุปกรณ์ / ยา เหรียญ วัตถุดิบ) */
export const wantsDrop = (config: Pick<AutoChoice, "gear" | "loot">, gear: boolean): boolean => (gear ? config.gear : config.loot);

/** ตำแหน่งที่ห้องรู้ตามหลังตัวบนจอ (เดิน 220 ต่อวินาที หน่วง 0.2 วินาที = 44): ขอได้เมื่อห้องเห็นเราใกล้กว่าระยะที่ห้องรับลบเผื่อ จึงไม่โดนตอบว่าไกลเกิน */
export const LOOT_ROOM_REACH = PICKUP_RANGE - 12;

/** เท้าแตะชิ้นนี้ไหม · feet = ตัวเราบนจอ (นำหน้าห้องเล็กน้อย) room = ตำแหน่งที่ห้องรู้ · เดิมรอห้องตามทันจึงหยุดยืนทุกชิ้น */
export const touches = (drop: Point, feet: Point, room: Point): boolean =>
  distance(room, drop) <= CONTACT_RADIUS || (distance(feet, drop) <= CONTACT_RADIUS && distance(room, drop) <= LOOT_ROOM_REACH);

/** ของที่เท้าแตะตอนนี้ ใกล้ก่อน ไม่เกิน LOOT_BATCH · ระยะแตะเดียวกับเดินเก็บเอง */
export function touchedDrops(feet: Point, room: Point, drops: readonly AutoDrop[]): string[] {
  return drops
    .filter((d) => touches(d, feet, room))
    .map((d) => ({ id: d.id, d: distance(feet, d) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, LOOT_BATCH)
    .map((d) => d.id);
}
