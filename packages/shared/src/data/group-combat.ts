// (G3.9 + G3.10 แชมป์ ทีม H 25 ธ.ค. 2026 เจ้าของสั่ง) ตีเป็นหมู่ และดาเมจแบ่งลงโล่กับเลือด
// ค่าตั้งต้นทั้งหมดอยู่ที่นี่ที่เดียว ปรับได้ · เซิร์ฟเวอร์ตัดสิน (rooms/FieldRoom.ts rules/monster-shield.ts rooms/monsters.ts)
//
// G3.9 ตีหมู่ ทุกอาชีพ
// - ดาบและ Novice: ท่าเป้าเดี่ยว (ตีปกติ) โดนทุกตัวในวงดาบ ตัวหลักเต็ม ตัวข้าง melee.sidePct · รวมตัวหลักไม่เกิน maxTargets
//   วงดาบ = พัดหน้าตัวไปทางตัวหลัก รัศมีเท่าระยะตีของจังหวะนั้น กว้าง arcDeg องศา
//   ท่าพื้นที่ที่มีตัวข้างอยู่แล้ว (ผ่าหนัก เดิม 50%) ใช้ melee.sidePct เท่ากัน · ท่าพื้นที่ที่โดนเต็มทุกตัวอยู่แล้วคงเดิม
// - Archer Mage: ท่าเป้าเดี่ยวกระจายรอบจุดโดน ranged.radius ตัวข้าง ranged.sidePct · ท่าที่เป็นพื้นที่อยู่แล้วไม่กระจายเพิ่ม
// - ฮิตข้างไม่นับสะสม: ไม่ใช้นับโต้กลับ ดาบคม ล่า ชีพจร น้ำค้าง ถ่าน สถานะเวท และไม่นับฆ่าหลายตัวในท่าเดียว
//
// G3.10 โล่กับเลือดลดพร้อมกัน (เจ้าของ: Lv 10 ตีมอน Lv 15 ง่ายไป โล่แตกแล้วสตันจนมอนไม่ได้ตี)
// - ระหว่างมีโล่: ดาเมจลงโล่ shield.splitPct ที่เหลือลงเลือด · โล่เหลือน้อยกว่าส่วนของโล่ ส่วนเกินลงเลือด (รวมไม่หาย)
// - โล่แตก: สตันและดาเมจแรงขึ้นแบบเดิม · หายสตันแล้ว refillAfterStunMs โล่กลับมาเต็มในทีเดียว (แถบเต็มกลับ อ่านง่าย)

export const GROUP_HITS = {
  melee: { sidePct: 70, maxTargets: 5, arcDeg: 120 },
  ranged: { radius: 90, sidePct: 50, maxTargets: 5 },
} as const;

/**
 * รหัสจังหวะ (HitEvent.hitIndex) ของฮิตข้างที่ G3.9 เพิ่ม เริ่มที่ค่านี้ · ฮิตข้างแต่ละตัวได้รหัสของตัวเอง
 * ภาพใช้รหัส (actionId, hitIndex, targetId) กันเลขซ้ำอยู่แล้ว · รหัส 100 ขึ้นไปไม่วาดเส้นเวท 541 ไม่ถือเป็นลูกธนูลูกหลัก
 */
export const GROUP_HIT_INDEX = 200;

/** รหัสจังหวะของฮิตข้างตัวที่ k (เริ่ม 0) ของจังหวะ beatIndex ในท่าเดียวกัน */
export function groupHitIndex(beatIndex: number, k: number): number {
  return GROUP_HIT_INDEX + beatIndex * Math.max(GROUP_HITS.melee.maxTargets, GROUP_HITS.ranged.maxTargets) + k;
}

export const SHIELD_FLOW = {
  splitPct: 65,
  refillAfterStunMs: 5000,
} as const;
