// (G4.20 · แชมป์ ทีม H 19 ธ.ค. 2026) สวิตช์ค่าพลังต่อสู้ Warrior (ATK DEF HP จากเลเวล สเตตัส อาชีพ)
// ค่าเริ่มต้นปิด: ดาเมจ ดาเมจที่รับ และ HP เท่าเกมวันนี้ทุกอย่าง (หน้าต่างสเตตัสแสดงค่าที่ใช้จริงวันนี้)
// เปิดด้วย UPCLASS_COMBAT_STATS=1 ตอนเปิดเซิร์ฟเวอร์ · หัวหน้าเปิดหลังเจ้าของรับตาราง coord/warrior-stats-proposal.md
// เปิดแล้ว: ตีมอน = ดาเมจท่า × ATK ÷ 50 · โดนตี = ดาเมจมอน × 110 ÷ (100 + DEF) · HP สูงสุดตามสูตร · โหมด Mage ทดลองไม่เปลี่ยน
import { warriorCombatStats, type CombatStatsView, type GearStats } from "@upclass/shared/rules/derived-stats.ts";
import { effectiveStats, skillRanksOf } from "@upclass/shared/rules/growth.ts";
import type { GrowthSeat } from "./room-growth.ts";
import { noviceClassOf, noviceCombat } from "@upclass/shared/rules/novice.ts";
import { CLASS_PROFILES } from "@upclass/shared/data/novice.ts";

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
  return seat.noviceProfile ? CLASS_PROFILES[noviceClassOf(seat.jobId)].mpRegen * (peaceful ? 3 : 1) : undefined;
}

/**
 * ค่าพลังของผู้เล่นตอนนี้ (สวิตช์ปิดหรือ Mage ทดลอง = ค่าที่เกมใช้วันนี้) · อุปกรณ์ยังไม่มีค่า G7.13 ส่ง gear เมื่อมีแล้ว
 * ห้องเรียกตอนตี ตอนโดนตี และตอนตั้ง HP สูงสุด (คิดใหม่ทุกครั้ง ไม่เก็บ จึงตรงกับแต้มและเลเวลล่าสุดเสมอ)
 */
export function seatCombatStats(seat: GrowthSeat, level: number, gear?: GearStats): CombatStatsView {
  const bonus = seat.gearBonus;
  if (seat.noviceProfile) return noviceCombat(level, noviceClassOf(seat.jobId), seat.record.statsAdded, { ...bonus, ...gear });
  // (G7.75 ทีม H) สวิตช์เปิด (Warrior): ค่าจากอุปกรณ์เข้าสูตร G4.20 ทาง input.gear (HP จากอุปกรณ์ได้ % หัวใจเหล็กด้วย)
  // เหมือนที่หน้าตัวละครคิดดูผลก่อนกด + (stat-preview) จึงตรงกันทุกตัวเลข · สวิตช์ปิดหรือ Mage/Archer ทดลอง: บวกบนค่าตามเลเวล (G8.33)
  if (seat.combatLive) {
    const own = gear ?? { atk: bonus.atk, def: bonus.def, matk: bonus.matk, hp: bonus.hp };
    return warriorCombatStats({ level, jobId: seat.jobId, stats: effectiveStats(seat.record.statsAdded), skillRanks: skillRanksOf(seat.record.skillsLearned), gear: own }, true);
  }
  const base = warriorCombatStats({ level, jobId: seat.jobId, stats: effectiveStats(seat.record.statsAdded), skillRanks: skillRanksOf(seat.record.skillsLearned), gear }, false);
  return { ...base, atk: base.atk + bonus.atk, matk: base.matk + bonus.matk, def: base.def + bonus.def, maxHp: base.maxHp + bonus.hp };
}
