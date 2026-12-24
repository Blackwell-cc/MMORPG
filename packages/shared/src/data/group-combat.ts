// (G3.9 + G3.10 แชมป์ ทีม H 25 ธ.ค. 2026 เจ้าของสั่ง) ตีเป็นหมู่ และดาเมจแบ่งลงโล่กับเลือด
// ค่าตั้งต้นทั้งหมดอยู่ที่นี่ที่เดียว ปรับได้ · เซิร์ฟเวอร์ตัดสิน (rooms/FieldRoom.ts rules/monster-shield.ts rooms/monsters.ts)
//
// G3.9 ตีหมู่ ทุกอาชีพ
// - ดาบและ Novice: ท่าเป้าเดี่ยว (ตีปกติ) โดนทุกตัวในวงดาบ ตัวหลักเต็ม ตัวข้าง melee.sidePct · รวมตัวหลักไม่เกิน maxTargets
//   วงดาบ = พัดหน้าตัวไปทางตัวหลัก รัศมีเท่าระยะตีของจังหวะนั้น กว้าง arcDeg องศา
//   ท่าพื้นที่ (กวาด ฟันฉับ แผ่นดิน ฯลฯ) โดนเต็มทุกตัว สูงสุด 8 เหมือนเดิม (หัวหน้าสั่งคืน 25 ธ.ค.) · ผ่าหนักตัวข้าง 70% (warrior.ts เดิม 50%) โบนัสระดับ 5 เป็น 90%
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

/**
 * (G3.10 เกณฑ์ของหัวหน้า 25 ธ.ค.: Lv 10 สู้มอน Lv 15 ตัวเดียว มอนต้องตีโดนอย่างน้อย 3 ครั้งก่อนตาย ไม่หลบไม่กินยาต้องรู้สึกเสี่ยง)
 * แบ่งโล่กับเลือดอย่างเดียวไม่พอ (Lv 10 ฆ่า Lv 15 ใน 1.6–3.4 วินาที มอนตีโดน 0–1 ครั้ง) จึงเพิ่มกติกานี้ · เสนอ ยังไม่อนุมัติ
 * มอนเลเวลสูงกว่าผู้เล่นเกิน freeLevels: ดาเมจที่ผู้เล่นทำได้ลด perLevelPct ต่อเลเวลที่เกิน ไม่ต่ำกว่า floorPct
 * สตันจากท่า (โล่ผลัก กระแทกโล่) สั้นลงสัดส่วนเดียวกัน · สตันโล่แตกเต็มเหมือนเดิม
 * มอนเลเวลเท่ากัน ต่ำกว่า หรือสูงกว่าไม่เกิน freeLevels ไม่เปลี่ยน · perLevelPct 0 = ปิด · ใช้กับสาย Novice (G4.24) แบบเกราะมอน
 * จำลอง Lv 10 (STR +18 VIT +9) กับ Lv 15 ตัวเดียว ไม่หลบ ไม่กินยา: 22% → ฆ่า 6–10 วินาที มอนตีโดน 2–3 ครั้ง (ใช้สกิล) 3–6 ครั้ง (ตีปกติ) ไม่ตาย
 * 20% → โดน 1–2 / 3–6 · 25% → โดน 3–6 (ใช้สกิล) แต่ตีปกติอย่างเดียวตาย · มอนเลเวลเดียวกันในทุ่งแรกไม่เปลี่ยน
 */
export const HIGHER_MONSTER = { freeLevels: 2, perLevelPct: 22, floorPct: 25 };

/** เปอร์เซ็นต์ดาเมจที่ผู้เล่นเลเวลนี้ทำกับมอนเลเวลนั้น (100 = เต็ม) */
export function higherMonsterDamagePct(playerLevel: number, monsterLevel: number): number {
  const over = Math.floor(monsterLevel) - Math.floor(playerLevel) - HIGHER_MONSTER.freeLevels;
  return over > 0 ? Math.max(HIGHER_MONSTER.floorPct, 100 - over * HIGHER_MONSTER.perLevelPct) : 100;
}
