// (G7.75 · แชมป์ ทีม H 19 ธ.ค. 2026) ค่าพลังของอุปกรณ์ทุ่งใบอ่อน · ค่าทดลองในเกมจริง
// ที่มา: ตาราง "ทดลองกับดรอปทุ่งใบอ่อน" ใน coord/visual-handoff-meadow-levels.md (ข้อเสนอ G7.66 ของ Codex)
// เจ้าของตอบ "ใช้ค่าที่เสนอ" 19 ธ.ค. 2026 · ตัวเลขเป็นของเจ้าของ ห้ามแก้เอง
// ไม่มีโบนัสชุด: รวมทีละชิ้นเท่านั้น (rules/gear-stats.ts) · ของที่ไม่อยู่ในตาราง = 0
// มีผลเฉพาะเมื่อสวิตช์ค่าพลัง UPCLASS_COMBAT_STATS เปิด และเฉพาะของที่ใช้ได้จริงตาม HAND_RULES (activeEquipment)

import { ITEM } from "./items.ts";

/** ค่าที่ของชิ้นหนึ่งให้ (ไม่ใส่ = 0) · ชนิดเดียวกับ GearStatLine ใน rules/gear-stats.ts */
export interface GearBonus {
  atk?: number;
  def?: number;
  matk?: number;
  mdef?: number;
  hp?: number;
  /** MP ยังไม่ใช้บนเซิร์ฟเวอร์ (ค่าพลังต่อสู้ยังไม่มี MP) · เก็บตัวเลขที่เจ้าของรับไว้ก่อน */
  mp?: number;
}

/**
 * ของดรอปอาชีพที่ยังไม่มีในเกม (ยังไม่ลงใน ITEM และ EQUIPMENT) · รหัสตามแบบ Codex previews/meadow-class-drops
 * ใส่ค่ารอไว้ให้ใช้ได้ทันทีเมื่อเปิดดรอป · วันนี้ไม่มีใครสวมได้ จึงไม่มีผล
 */
export const PENDING_GEAR_ID = {
  acornBow: "weapon.acorn-bow",
  leafStaff: "weapon.leaf-staff",
  puffcapBook: "offhand.puffcap-book",
} as const;

/** ค่าต่อชนิดไอเทม (G7.66 ที่เจ้าของรับ) */
export const MEADOW_GEAR_STATS: Readonly<Record<string, GearBonus>> = {
  // ผ้าคาดหัวใบโอ๊ก · ทุกอาชีพ
  [ITEM.leatherCap]: { hp: 10 },
  // กางเกงนักเดินทาง · ทุกอาชีพ
  [ITEM.travelerPants]: { def: 2 },
  // เสื้อนักเดินทางพร้อมเข็มขัด · ทุกอาชีพ
  [ITEM.travelerOutfit]: { def: 3, hp: 5 },
  // โล่นักเดินทาง · Warrior
  [ITEM.travelerShield]: { def: 3, hp: 15 },
  // โล่พรานป่า · Warrior
  [ITEM.trackerShield]: { def: 5 },
  // ดาบพรานป่า · Warrior
  [ITEM.trackerSword]: { atk: 7 },
  // ธนูปีกด้วงลูกโอ๊ก · Archer (ยังไม่มีในเกม)
  [PENDING_GEAR_ID.acornBow]: { atk: 7 },
  // คทาหยดใบอ่อน · Mage (ยังไม่มีในเกม)
  [PENDING_GEAR_ID.leafStaff]: { matk: 6 },
  // ตำราสปอร์ปุ๊กปิ๊ก · Mage (ยังไม่มีในเกม · MP ยังไม่ใช้)
  [PENDING_GEAR_ID.puffcapBook]: { mp: 12 },
};
