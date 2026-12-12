// ตารางท่า Warrior ของวง 1 · เจ้าของไฟล์: ลูกทีม ก
// ย้ายตัวเลขจากตัวอย่างออฟไลน์ของ Codex ที่ commit 825ab39 (ห้ามแก้ไฟล์ใน previews/):
// - ตีปกติ 3 จังหวะ: previews/warrior-basic-combo/combat.mjs (ATTACKS, END = 0.93 วินาที)
//   ตัวอย่างเดิมกดครั้งเดียวได้ครบ 3 ฟัน ในเกมออนไลน์แยกเป็นคลิกละ 1 ฟัน และคลิกต่อเนื่องเป็นคอมโบ
//   แต่ละจังหวะเริ่ม 105 มิลลิวินาทีก่อนจังหวะโดน คลิกรัวจึงได้เวลาตรงกับตัวอย่างทุกจังหวะ:
//   โดนที่ 105, 330, 625 และจบที่ 930 มิลลิวินาที
// - สกิล 1 ดาบกวาด: ภาพที่เจ้าของอนุมัติ docs/21-warrior-wide-sweep.md และ previews/warrior-wide-sweep/sim.mjs
//   (ATTACK.sweep ใน codex/minimap-classic-v62 ที่ 233379a) เป็นการกวาดครั้งเดียว ไม่ใช่ 3 จังหวะแบบ warrior-motion เดิม
//   ใช้เฉพาะเวลาและรูปทรงจากภาพ ส่วนความแรงเป็นค่าทดลองของเรา เจ้าของสั่งว่าไม่คัดลอกตัวเลขความสมดุลจากเดโมอัตโนมัติ
// - ACTIONS.slash ใน sim.mjs (ฟันเดียว 20 ดาเมจ) ไม่ใช้ เพราะ combat.mjs เป็นตีปกติที่ทำทีหลัง
// ตัวอย่างของ Codex เป็นภาพด้านข้าง เกมจริงมองจากมุมสูง ระยะจึงวัดเป็นวงรอบตัว และสกิลกวาดเป็นพัด
// ค่าทุกตัวเป็น **ค่าทดลอง**

import type { MoveDef } from "./moves.ts";

/** ตีปกติ 3 จังหวะ คลิกละ 1 จังหวะ ล็อกมอนที่ใกล้เมาส์ที่สุดในระยะ */
export const WARRIOR_BASIC_COMBO: readonly MoveDef[] = [
  {
    moveId: "warrior.basic", name: "ฟันขวาง", actor: "player", targeting: "lock", telegraphed: false,
    durationMs: 225, cooldownMs: 225,
    beats: [{ atMs: 105, swingAtMs: 75, damage: 18, reach: 165, push: 12, hitStopMs: 26, lunge: 13 }],
  },
  {
    moveId: "warrior.basic", name: "ตวัดขึ้น", actor: "player", targeting: "lock", telegraphed: false,
    durationMs: 295, cooldownMs: 295,
    beats: [{ atMs: 105, swingAtMs: 68, damage: 24, reach: 169, push: 17, hitStopMs: 32, lunge: 17 }],
  },
  {
    moveId: "warrior.basic", name: "ฟันลง", actor: "player", targeting: "lock", telegraphed: false,
    durationMs: 410, cooldownMs: 410,
    beats: [{ atMs: 105, swingAtMs: 62, damage: 36, reach: 194, push: 48, hitStopMs: 56, lunge: 33 }],
  },
];

/**
 * สกิล 1 ดาบกวาด: ง้างสั้น แล้วกวาดครั้งเดียวเป็นพัดกว้างไปทางเมาส์ โดนทุกตัวในพัดได้ตัวละ 1 ครั้งต่อการใช้ (ชื่อชั่วคราว)
 * เวลาและรูปทรงตามภาพที่อนุมัติ (docs/21-warrior-wide-sweep.md, sim.mjs ATTACK.sweep):
 *   ดาบเริ่มเคลื่อน 197 (activeFrom) โดน 258 (contact) รอยดาบจบ 359 (activeTo) จบท่า 583 (end) กว้าง 164 องศา
 * ความแรงเป็นค่าทดลองของเรา ไม่ใช่ตัวเลขเดโม (เดโมใช้ดาเมจ 44 ระยะ 326)
 * เดโมให้วงขยายออกจากตัวภายใน 84 มิลลิวินาทีหลังโดน เซิร์ฟเวอร์ตัดสินทั้งพัดทีเดียวที่ 258 ฝั่งภาพไล่แสงตามระยะเองได้
 */
export const WARRIOR_SKILL1: MoveDef = {
  moveId: "warrior.skill1", name: "ดาบกวาด", actor: "player", targeting: "cone", telegraphed: false,
  /** จบท่า 583 ตามภาพ (sim.mjs end .583) · docs/21 */
  durationMs: 583,
  /** คงค่าเดิม 1.28 วินาที · ทดลอง */
  cooldownMs: 1280,
  /** พัดกว้างทั้งหมด 164 องศา (ซ้ายขวาข้างละ 82) รูปทรงที่เจ้าของสั่ง · docs/21 */
  spread: (164 * Math.PI) / 180,
  beats: [
    {
      /** เวลาตามภาพ: ดาบเริ่มเคลื่อน 197 โดน 258 รอยดาบจบ 359 · docs/21 */
      swingAtMs: 197, atMs: 258, swingEndMs: 359,
      /** 74 = ดาเมจรวมต่อการใช้เท่าแบบ 3 จังหวะเดิม (17+21+36) · ทดลอง */
      damage: 74,
      /** ระยะ 320 กว้างกว่าตีปกติ (165–194) ชัดเจน · ทดลอง (เดโมใช้ 326) */
      reach: 320,
      /** ดันถอย ภาพค้าง และพุ่งตัว ใช้ค่าของจังหวะปิดท้ายเดิม · ทดลอง */
      push: 76, hitStopMs: 66, lunge: 23,
    },
  ],
};

/** สกิลที่ Warrior ใช้ได้ในวง 1 */
export const WARRIOR_SKILLS: Readonly<Record<string, MoveDef>> = {
  [WARRIOR_SKILL1.moveId]: WARRIOR_SKILL1,
};

export const WARRIOR_COMBAT = {
  /** จังหวะคอมโบจบแล้วคลิกต่อภายในเวลานี้ได้จังหวะถัดไป เกินแล้วเริ่มจังหวะแรกใหม่ · ทดลอง */
  comboWindowMs: 400,
  /** คลิกก่อนท่าเดิมจบไม่เกินเวลานี้ เซิร์ฟเวอร์จำไว้แล้วเริ่มทันทีที่ท่าเดิมจบ (sim.mjs ใช้ 0.15 วินาที) */
  inputBufferMs: 150,
  /** ยอมให้เป้าอยู่ไกลเกินระยะได้อีกเท่านี้ เผื่อตำแหน่งที่เครื่องผู้เล่นเห็นช้ากว่าเซิร์ฟเวอร์ · ทดลอง */
  reachTolerance: 24,
  /** โอกาสคริติคอล · ทดลอง (ตัวอย่างล่าสุดของ Codex ใช้ 0) */
  criticalChance: 0.05,
  criticalMultiplier: 1.5,
  /** สกิลกวาดโดนได้ไม่เกินกี่ตัวต่อการใช้ · ทดลอง */
  maxTargetsPerBeat: 8,
} as const;
