import { withMageSpecialty } from "@upclass/shared/data/mage-ii.ts";
import { gearCombat } from "@upclass/shared/rules/gear-stats.ts";
import { STAT_IDS } from "@upclass/shared/data/growth.ts";
import { referenceCombatStats, progressionCombat } from "@upclass/shared/rules/derived-stats.ts";
import { playerAttackMultiplier } from "@upclass/shared/data/progression.ts";
import { OPENING, type OpeningClass } from "@upclass/shared/rules/class-opening.ts";
let progress = false;
let classTrial = false;
export function setClassTrial(on: boolean) { classTrial = on; }
export function classTrialOn() { return progress && classTrial; }
export function openingClass(seat: GrowthSeat): OpeningClass | undefined {
  // (G1.26 แชมป์) ตัวละครสาย Novice (G4.25 G5.1) ใช้สูตร Novice เสมอ ไม่รับค่าตั้งต้นของคลาสทดลอง
  if (!classTrialOn() || seat.noviceProfile) return undefined;
  return seat.archerTrial ? "archer" : seat.trialRanged ? "mage" : "warrior";
}
export function openingStats(seat: GrowthSeat) {
  const role = openingClass(seat);
  return role ? OPENING[role] : undefined;
}
export const gearEffectsOn = () => progress;
export function setGearEffects(enabled: boolean) { const prior = progress; progress = enabled; return prior; }
export function equippedStats(seat: GrowthSeat) {
  const stats = effectiveStats(seat.record.statsAdded);
  const base = openingStats(seat);
  for (const id of STAT_IDS) stats[id] = (base ? base[id] + seat.record.statsAdded[id] : stats[id]) + seat.worn.stats[id];
  if (seat.assassinTrial) stats.agi += seat.record.skillsLearned['assassin.instinct'] ?? 0;
  return stats;
}
// (G4.20 · แชมป์ ทีม H 19 ธ.ค. 2026) สวิตช์ค่าพลังต่อสู้ Warrior (ATK DEF HP จากเลเวล สเตตัส อาชีพ)
// ค่าเริ่มต้นปิด: ดาเมจ ดาเมจที่รับ และ HP เท่าเกมวันนี้ทุกอย่าง (หน้าต่างสเตตัสแสดงค่าที่ใช้จริงวันนี้)
// เปิดด้วย UPCLASS_COMBAT_STATS=1 ตอนเปิดเซิร์ฟเวอร์ · หัวหน้าเปิดหลังเจ้าของรับตาราง coord/warrior-stats-proposal.md
// เปิดแล้ว: ตีมอน = ดาเมจท่า × ATK ÷ 50 · โดนตี = ดาเมจมอน × 110 ÷ (100 + DEF) · HP สูงสุดตามสูตร · โหมด Mage ทดลองไม่เปลี่ยน
import { warriorCombatStats, type CombatStatsView, type GearStats } from "@upclass/shared/rules/derived-stats.ts";
import { effectiveStats, skillRanksOf } from "@upclass/shared/rules/growth.ts";
import type { GrowthSeat } from "./room-growth.ts";
import { noviceClassOf, noviceCombat, noviceHpRegen, noviceMpRegen, noviceStats } from "@upclass/shared/rules/novice.ts";
import { wardCapPct } from "@upclass/shared/rules/cleric-stats.ts";
import { NOVICE_BODY, NOVICE_CALM } from "@upclass/shared/rules/novice-skills.ts";

let on = false;

/** สวิตช์เปิดอยู่ไหม */
export function combatStatsOn(): boolean {
  return on;
}

/** ตั้งสวิตช์ · คืนค่าเดิม (ทดสอบใช้คืนสภาพ) */
export function setCombatStats(value: boolean): boolean {
  const before = on;
  on = value;
  return before;
}

/** UPCLASS_COMBAT_STATS=1 (หรือ true) = เปิด */
export function combatStatsFromEnv(env: NodeJS.ProcessEnv = process.env): boolean {
  const v = env.UPCLASS_COMBAT_STATS?.trim().toLowerCase();
  return v === "1" || v === "true";
}

export function seatMpRegen(seat: GrowthSeat, peaceful: boolean): number | undefined {
  // (G5.81 แชมป์ ทีม H) ใจนิ่ง (ติดตัว Novice): มานาฟื้นไวขึ้นตามเปอร์เซ็นต์ของระดับ · เปลี่ยนอาชีพแล้วหยุดทำงาน
  return seat.noviceProfile ? noviceMpRegen(noviceClassOf(seat.jobId), seat.maxMp, peaceful) * (100 + seat.noviceValue(NOVICE_CALM)) / 100 : undefined;
}

/**
 * (G4.36 แชมป์ ทีม H 27 ธ.ค. เจ้าของสั่ง) เลือดที่ฟื้นต่อวินาทีของทาง Novice ทุกอาชีพ ฟื้นระหว่างสู้ด้วย · VIT รวมอาชีพ แต้มที่ลง และของที่สวม
 * เหมือน HP สูงสุด · ตัวละครแบบเดิม = undefined (ห้องใช้ PLAYER.regen* เหมือนเดิม)
 */
export function seatHpRegen(seat: GrowthSeat, level: number, peaceful: boolean): number | undefined {
  if (!seat.noviceProfile) return undefined;
  const vit = noviceStats(seat.record.statsAdded, noviceClassOf(seat.jobId)).vit + seat.worn.stats.vit;
  return noviceHpRegen(level, vit, peaceful);
}

/** (G5.129) เพดานโล่ที่ Cleric คนนี้สร้าง (% ของ HP สูงสุดของผู้รับ) ตาม VIT รวมของผู้ร่าย · ตัวทดลองแบบเดิม = ค่าฐาน */
export function seatWardCap(seat: GrowthSeat): number {
  return wardCapPct(seat.noviceProfile ? noviceStats(seat.record.statsAdded, noviceClassOf(seat.jobId)).vit + seat.worn.stats.vit : 0);
}

/**
 * ค่าพลังของผู้เล่นตอนนี้ (สวิตช์ปิดหรือ Mage ทดลอง = ค่าที่เกมใช้วันนี้) · อุปกรณ์ยังไม่มีค่า G7.13 ส่ง gear เมื่อมีแล้ว
 * ห้องเรียกตอนตี ตอนโดนตี และตอนตั้ง HP สูงสุด (คิดใหม่ทุกครั้ง ไม่เก็บ จึงตรงกับแต้มและเลเวลล่าสุดเสมอ)
 */
export function seatCombatStats(seat: GrowthSeat, level: number, gear?: GearStats): CombatStatsView {
  return withMageSpecialty(baseSeatCombatStats(seat, level, gear), seat.magePath);
}

function baseSeatCombatStats(seat: GrowthSeat, level: number, gear?: GearStats): CombatStatsView {
  const bonus = seat.gearBonus;
  // (G1.26 แชมป์) Novice ก่อนสวิตช์ผลอุปกรณ์: index.ts เปิด gear effects เมื่อไม่ตั้ง UPCLASS_COMBAT_STATS
  // ถ้าเช็ก progress ก่อน ตัว Novice ได้ค่าพลัง progression (profile ไม่ใช่ novice) HUD ขึ้น Warrior และไม่มีแผงเลือกอาชีพ
  // อุปกรณ์เข้าแบบเดิมของทาง Novice (gearBonus และ gear ที่ส่งมา) · (G7.103) MP จากอุปกรณ์เข้าทาง seat.noviceGear() เหมือน refreshNoviceMp
  // (G5.78) แต้มรวม DEX จากเนตรเวหาของ Archer (seat.noviceAdded) ให้ตรงกับ DEX ที่หน้าตัวละครแสดง
  if (seat.noviceProfile) {
    const out = noviceCombat(level, noviceClassOf(seat.jobId), seat.noviceAdded(), { ...seat.noviceGear(), ...gear });
    // (G5.81 แชมป์ ทีม H) ร่างกายแข็งแรง (ติดตัว Novice): HP สูงสุดเพิ่มตามเปอร์เซ็นต์ของระดับ · เปลี่ยนอาชีพแล้วหยุดทำงาน
    const body = seat.noviceValue(NOVICE_BODY);
    if (body) out.maxHp = Math.round(out.maxHp * (100 + body) / 100);
    return out;
  }
  if (progress) {
    const result = progressionCombat({ level, jobId:seat.jobId, stats:equippedStats(seat), skillRanks: skillRanksOf(seat.record.skillsLearned),
    gear:gear ?? gearCombat(seat.worn) },seat.combatLive ? "full" : "level");
    const role = openingClass(seat);
    if (role) result.openingClass = role;
    return result;
  }
  // (G7.75 ทีม H) สวิตช์เปิด (Warrior): ค่าจากอุปกรณ์เข้าสูตร G4.20 ทาง input.gear (HP จากอุปกรณ์ได้ % หัวใจเหล็กด้วย)
  // เหมือนที่หน้าตัวละครคิดดูผลก่อนกด + (stat-preview) จึงตรงกันทุกตัวเลข · สวิตช์ปิดหรือ Mage/Archer ทดลอง: บวกบนค่าตามเลเวล (G8.33)
  const stats=effectiveStats(seat.record.statsAdded);
  if (seat.assassinTrial) stats.agi+=seat.record.skillsLearned["assassin.instinct"]??0;
  if (seat.combatLive) {
    const own = gear ?? { atk: bonus.atk, def: bonus.def, matk: bonus.matk, hp: bonus.hp };
    return warriorCombatStats({ level, jobId: seat.jobId, stats, skillRanks: skillRanksOf(seat.record.skillsLearned), gear: own }, true);
  }
  const base = warriorCombatStats({ level, jobId: seat.jobId, stats, skillRanks: skillRanksOf(seat.record.skillsLearned), gear }, false);
  return { ...base, atk: base.atk + bonus.atk, matk: base.matk + bonus.matk, def: base.def + bonus.def, maxHp: base.maxHp + bonus.hp };
}
// G7.83 • trial classes still use the original level curve. +6 MATK is worth +7 physical ATK.
export function meadowAttackFactor(level: number, mage: boolean, gear?: GearStats) {
  const bonus = mage ? (gear?.matk ?? 0) * 7 / 6 : (gear?.atk ?? 0);
  return playerAttackMultiplier(level) + bonus / referenceCombatStats().atk;
}

// Carry sub-point bonuses across hits of one player, keeping separate ledgers for each effect.
// This avoids rounding a 0.35% bonus to zero on every beginner hit.
export class GearFractions {
  private rest = { damage: 0, guard: 0, break: 0, defense: 0 };
  take(key: keyof GearFractions["rest"], base: number, bp: number) {
    if (base <= 0 || bp <= 0) return 0;
    const total = this.rest[key] + base * bp;
    const whole = Math.floor(total / 10000);
    this.rest[key] = total - whole * 10000;
    return whole;
  }
}
