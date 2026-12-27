// (G5.81 + G4.8 แชมป์ ทีม H 25 ธ.ค. 2026) กติกาผังสกิล Novice ที่เซิร์ฟเวอร์และหน้าจอใช้ร่วมกัน (ฟังก์ชันล้วน)
// ใครอยู่ผัง Novice: ตัวละครสาย Novice (โหมด Novice) ที่ยังไม่เปลี่ยนอาชีพ · ตัวละครเดิมนอกโหมด Novice ใช้ผัง Warrior ตามเดิม
// แต้มที่นับในผัง Novice = แต้มที่ลงในสกิล Novice เท่านั้น: แต้ม Warrior ที่ตัว Novice เคยลงก่อน G5.81 จึงได้คืนครบ (ไม่ต้องเขียนเซฟ)
// เปลี่ยนอาชีพ: ล้างแต้มที่ลงไว้ทั้งหมดในรายการเดียวกับการเปลี่ยนอาชีพ (persistence changeFirstClass) อาชีพใหม่เริ่มเหมือนวันนี้พอดี

import { ARCHER_SKILL_BOOK } from "../data/archer.ts";
import { GROWTH, SKILL_BY_ID } from "../data/growth.ts";
import { MAGE_SKILL_BOOK } from "../data/mage-skills.ts";
import { NOVICE_SKILL_BOOK, NOVICE_SKILLS, SKILL_RESET, noviceSkillEffect, type NoviceSkill } from "../data/novice-skills.ts";
import { jobMaxLevelOf, skillRankOf, sumLearned } from "./growth.ts";

export const NOVICE_SLASH = "novice.slash";
export const NOVICE_PUSH = "novice.push";
export const NOVICE_BREATH = "novice.breath";
export const NOVICE_VIGOR = "novice.vigor";
export const NOVICE_BODY = "novice.body";
export const NOVICE_CALM = "novice.calm";

/** แต้มที่ลงในสกิล Novice เท่านั้น (รายการอื่นในเซฟไม่นับในผัง Novice) */
export function noviceLearned(learned: Readonly<Record<string, number>>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [id, n] of Object.entries(learned)) if (NOVICE_SKILL_BOOK.has(id)) out[id] = n;
  return out;
}

/** ระดับจริงของสกิล Novice (รวมระดับเริ่ม) · ไม่ใช่สกิล Novice = 0 */
export function noviceSkillRank(learned: Readonly<Record<string, number>>, id: string): number {
  const def = NOVICE_SKILL_BOOK.get(id);
  return def ? skillRankOf(learned, def) : 0;
}

/** ผลของสกิล Novice ตามแต้มที่ลงไว้ (ระดับ → effect) */
export function noviceSkillValue(learned: Readonly<Record<string, number>>, id: string): number {
  return noviceSkillEffect(id, noviceSkillRank(learned, id));
}

const BY_MOVE: ReadonlyMap<string, NoviceSkill> = new Map(NOVICE_SKILLS.filter((s) => s.move).map((s) => [s.move!, s]));

/** สกิล Novice ที่เล่นท่าเดิมนี้ (ดาบกวาด → ฟันฉับ · กระแทกโล่ → โล่ผลัก) */
export function noviceSkillForMove(moveId: string): NoviceSkill | undefined {
  return BY_MOVE.get(moveId);
}

/** สกิลของอาชีพ Warrior Archer Mage (Novice ใช้ไม่ได้จนกว่าจะเปลี่ยนอาชีพ) */
export function isClassSkill(id: string): boolean {
  return !NOVICE_SKILL_BOOK.has(id) && (SKILL_BY_ID.has(id) || ARCHER_SKILL_BOOK.has(id) || MAGE_SKILL_BOOK.has(id));
}

/** แต้มสกิลที่ใช้ได้ในผัง Novice (Job Lv เดียวกับวันนี้: Job 1 = 0 · ขึ้น Job ละ 1) */
export function novicePointsEarned(jobLevel: number): number {
  const lv = Math.max(1, Math.floor(Number.isFinite(jobLevel) ? jobLevel : 1));
  return GROWTH.skillPoints.start + GROWTH.skillPoints.perJobLevel * (Math.min(lv, jobMaxLevelOf()) - 1);
}

/** แต้มสกิลที่ยังลงได้ในผัง Novice */
export function noviceSkillPointsLeft(jobLevel: number, learned: Readonly<Record<string, number>>): number {
  return Math.max(0, novicePointsEarned(jobLevel) - sumLearned(noviceLearned(learned)));
}

/** (G4.8) รีเซ็ตแต้มสกิลที่เลเวลนี้ต้องใช้ตั๋วคืนวิชาไหม */
export function skillResetNeedsTicket(level: number): boolean {
  return Math.floor(level) > SKILL_RESET.freeUntilLevel;
}
