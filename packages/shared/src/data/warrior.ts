// ตารางท่า Warrior ของวง 1 · เจ้าของไฟล์: ลูกทีม ก
// ย้ายตัวเลขจากตัวอย่างออฟไลน์ของ Codex ที่ commit 825ab39 (ห้ามแก้ไฟล์ใน previews/):
// - ตีปกติ 3 จังหวะ: previews/warrior-basic-combo/combat.mjs (ATTACKS, END = 0.93 วินาที)
//   ตัวอย่างเดิมกดครั้งเดียวได้ครบ 3 ฟัน ในเกมออนไลน์แยกเป็นคลิกละ 1 ฟัน และคลิกต่อเนื่องเป็นคอมโบ
//   แต่ละจังหวะเริ่ม 105 มิลลิวินาทีก่อนจังหวะโดน คลิกรัวจึงได้เวลาตรงกับตัวอย่างทุกจังหวะ:
//   โดนที่ 105, 330, 625 และจบที่ 930 มิลลิวินาที
// - สกิล 1: previews/warrior-motion/sim.mjs (ACTIONS.skill) 3 จังหวะ คูลดาวน์ 1.28 วินาที
//   ระยะต่อจังหวะ [148, 144, 158] ดันถอย [14, 20, 76] ภาพค้าง [33, 33, 66] พุ่งตัว [14, 13, 23]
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

/** สกิล 1 ดาบกวาด 3 จังหวะไปทางเมาส์ โดนทุกตัวในพัด (ชื่อชั่วคราว) */
export const WARRIOR_SKILL1: MoveDef = {
  moveId: "warrior.skill1", name: "ดาบกวาด", actor: "player", targeting: "cone", telegraphed: false,
  durationMs: 940, cooldownMs: 1280,
  /** พัดกว้าง 120 องศา · ทดลอง */
  spread: (120 * Math.PI) / 180,
  beats: [
    { atMs: 100, damage: 17, reach: 148, push: 14, hitStopMs: 33, lunge: 14 },
    { atMs: 340, damage: 21, reach: 144, push: 20, hitStopMs: 33, lunge: 13 },
    { atMs: 640, damage: 36, reach: 158, push: 76, hitStopMs: 66, lunge: 23 },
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
  /** สกิลกวาดโดนได้ไม่เกินกี่ตัวต่อจังหวะ · ทดลอง */
  maxTargetsPerBeat: 8,
} as const;
