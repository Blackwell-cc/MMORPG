import { referenceCombatStats } from "@upclass/shared/rules/derived-stats.ts";
import { playerAttackMultiplier } from "@upclass/shared/data/progression.ts";
// (G4.20 · แชมป์ ทีม H 19 ธ.ค. 2026) สวิตช์ค่าพลังต่อสู้ Warrior (ATK DEF HP จากเลเวล สเตตัส อาชีพ)
// ค่าเริ่มต้นปิด: ดาเมจ ดาเมจที่รับ และ HP เท่าเกมวันนี้ทุกอย่าง (หน้าต่างสเตตัสแสดงค่าที่ใช้จริงวันนี้)
// เปิดด้วย UPCLASS_COMBAT_STATS=1 ตอนเปิดเซิร์ฟเวอร์ · หัวหน้าเปิดหลังเจ้าของรับตาราง coord/warrior-stats-proposal.md
// เปิดแล้ว: ตีมอน = ดาเมจท่า × ATK ÷ 50 · โดนตี = ดาเมจมอน × 110 ÷ (100 + DEF) · HP สูงสุดตามสูตร · Mage และ Archer ใช้เส้นเลเวลเดิมบวกอุปกรณ์
import { warriorCombatStats, type CombatStatsView, type GearStats } from "@upclass/shared/rules/derived-stats.ts";
import { effectiveStats, skillRanksOf } from "@upclass/shared/rules/growth.ts";
import type { GrowthSeat } from "./room-growth.ts";

let on = false;
// G7.83: allow equipment with the existing level curve, separately from the full Warrior stat trial.
let gearOnly = false;
export const gearEffectsOn = () => on || gearOnly;
export function setGearEffects(value: boolean) { const before = gearOnly; gearOnly = value; return before; }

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

/**
 * ค่าพลังของผู้เล่นตอนนี้ (G7.83 แยกผลจากอุปกรณ์กับสูตรเติบโตของ Warrior) · (G7.75) อุปกรณ์ = seat.gear ที่ห้องตั้งจากของที่สวม
 * ห้องเรียกตอนตี ตอนโดนตี และตอนตั้ง HP สูงสุด (คิดใหม่ทุกครั้ง ไม่เก็บ จึงตรงกับแต้มและเลเวลล่าสุดเสมอ)
 */
export function seatCombatStats(seat: GrowthSeat, level: number, gear: GearStats = seat.gear): CombatStatsView {
  return warriorCombatStats({ level, jobId: seat.jobId, stats: effectiveStats(seat.record.statsAdded), skillRanks: skillRanksOf(seat.record.skillsLearned), gear, gearOnly: seat.gearOnly }, seat.combatLive);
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
